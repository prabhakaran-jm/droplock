import { AuroraDSQLPool } from "@aws/aurora-dsql-node-postgres-connector";
import { attachDatabasePool } from "@vercel/functions";
import type { PoolClient, QueryResult, QueryResultRow } from "pg";
import { resolveAwsCredentialsProvider, prefetchAwsCredentials } from "./aws-credentials";
import { resolveBurstConcurrency } from "./burst-batch";
import {
  INDEX_STATEMENTS,
  MIGRATION_STATEMENTS,
  SCHEMA_STATEMENTS,
} from "./db/schema";

export interface DbConfig {
  host: string;
  user: string;
  database?: string;
  region?: string;
  port?: number;
}

const globalForDb = globalThis as unknown as {
  auroraPool?: AuroraDSQLPool;
};

function readDbConfig(): DbConfig {
  const host =
    process.env.AURORA_DSQL_HOST ??
    process.env.DSQL_HOST ??
    process.env.PGHOST;
  if (!host) {
    throw new Error(
      "Missing Aurora DSQL host. Set AURORA_DSQL_HOST, DSQL_HOST, or PGHOST.",
    );
  }

  return {
    host,
    user:
      process.env.AURORA_DSQL_USER ??
      process.env.DSQL_USER ??
      process.env.PGUSER ??
      "admin",
    database:
      process.env.AURORA_DSQL_DATABASE ??
      process.env.DSQL_DATABASE ??
      process.env.PGDATABASE,
    region: process.env.AURORA_DSQL_REGION ?? process.env.AWS_REGION,
    port: process.env.AURORA_DSQL_PORT
      ? Number(process.env.AURORA_DSQL_PORT)
      : process.env.PGPORT
        ? Number(process.env.PGPORT)
        : undefined,
  };
}

export function getDbConfig(): DbConfig {
  return readDbConfig();
}

const QUERY_RETRY_MAX = 8;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientDbError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;

  const message = error.message.toLowerCase();
  return (
    message.includes("ebusy") ||
    message.includes("getaddrinfo") ||
    message.includes("enotfound") ||
    message.includes("etimedout") ||
    message.includes("failed to generate dsql token")
  );
}

async function connectWithRetry(): Promise<PoolClient> {
  for (let attempt = 0; attempt < QUERY_RETRY_MAX; attempt++) {
    try {
      return await getPool().connect();
    } catch (error) {
      if (!isTransientDbError(error) || attempt === QUERY_RETRY_MAX - 1) {
        throw error;
      }
      await sleep(100 * 2 ** attempt + Math.floor(Math.random() * 50));
    }
  }

  throw new Error("Unable to connect to Aurora DSQL");
}

/** Pre-warm OIDC credentials and pool connections before flash-sale bursts. */
export async function warmDbPool(): Promise<void> {
  await prefetchAwsCredentials();

  for (let attempt = 0; attempt < QUERY_RETRY_MAX; attempt++) {
    try {
      await getPool().query("SELECT 1");
      break;
    } catch (error) {
      if (!isTransientDbError(error) || attempt === QUERY_RETRY_MAX - 1) {
        throw error;
      }
      await sleep(100 * 2 ** attempt + Math.floor(Math.random() * 50));
    }
  }

  const warmCount = Math.min(
    Number(process.env.AURORA_DSQL_POOL_MAX ?? resolveBurstConcurrency()),
    resolveBurstConcurrency(),
  );
  for (let i = 0; i < warmCount; i++) {
    const client = await connectWithRetry();
    client.release();
    if (i < warmCount - 1) {
      await sleep(15);
    }
  }
}

export function getPool(): AuroraDSQLPool {
  if (!globalForDb.auroraPool) {
    const config = readDbConfig();
    const customCredentialsProvider = resolveAwsCredentialsProvider();

    const pool = new AuroraDSQLPool({
      host: config.host,
      user: config.user,
      ...(config.database ? { database: config.database } : {}),
      ...(config.region ? { region: config.region } : {}),
      ...(config.port ? { port: config.port } : {}),
      ...(customCredentialsProvider ? { customCredentialsProvider } : {}),
      max: Number(
        process.env.AURORA_DSQL_POOL_MAX ?? resolveBurstConcurrency(),
      ),
      idleTimeoutMillis: 60_000,
    });

    if (process.env.VERCEL) {
      attachDatabasePool(pool);
    }

    globalForDb.auroraPool = pool;
  }

  return globalForDb.auroraPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  for (let attempt = 0; attempt < QUERY_RETRY_MAX; attempt++) {
    try {
      return await getPool().query<T>(text, params);
    } catch (error) {
      if (!isTransientDbError(error) || attempt === QUERY_RETRY_MAX - 1) {
        throw error;
      }
      await sleep(100 * 2 ** attempt + Math.floor(Math.random() * 50));
    }
  }

  throw new Error("Aurora DSQL query failed after retries");
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await connectWithRetry();

  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function healthCheck(): Promise<void> {
  await query("SELECT 1");
}

export async function initializeSchema(): Promise<void> {
  for (const statement of SCHEMA_STATEMENTS) {
    await query(statement);
  }

  for (const statement of MIGRATION_STATEMENTS) {
    try {
      await query(statement);
    } catch (error) {
      if (!isDuplicateSchemaError(error)) {
        throw error;
      }
    }
  }

  for (const statement of INDEX_STATEMENTS) {
    await query(statement);
  }
}

function isDuplicateSchemaError(error: unknown): boolean {
  const pgError = error as { code?: string; message?: string };
  return (
    pgError.code === "42701" ||
    pgError.code === "42P07" ||
    pgError.message?.toLowerCase().includes("already exists") === true
  );
}

/** Aurora DSQL caps rows touched per transaction — batch wide deletes. */
export const DSQL_DELETE_BATCH_SIZE = 500;

export async function deletePurchaseAttemptsForDrop(
  dropId: string,
): Promise<void> {
  while (true) {
    const result = await query(
      `DELETE FROM purchase_attempts
       WHERE id IN (
         SELECT id FROM purchase_attempts
         WHERE drop_id = $1
         LIMIT $2
       )`,
      [dropId, DSQL_DELETE_BATCH_SIZE],
    );
    if ((result.rowCount ?? 0) === 0) break;
  }
}

export async function deleteOrdersForDrop(dropId: string): Promise<void> {
  while (true) {
    const result = await query(
      `DELETE FROM orders
       WHERE id IN (
         SELECT id FROM orders
         WHERE drop_id = $1
         LIMIT $2
       )`,
      [dropId, DSQL_DELETE_BATCH_SIZE],
    );
    if ((result.rowCount ?? 0) === 0) break;
  }
}

export async function deleteNaiveSimulationAttemptsForRun(
  runId: string,
): Promise<void> {
  while (true) {
    const result = await query(
      `DELETE FROM naive_simulation_attempts
       WHERE id IN (
         SELECT id FROM naive_simulation_attempts
         WHERE run_id = $1
         LIMIT $2
       )`,
      [runId, DSQL_DELETE_BATCH_SIZE],
    );
    if ((result.rowCount ?? 0) === 0) break;
  }
}

export async function closePool(): Promise<void> {
  if (globalForDb.auroraPool) {
    await globalForDb.auroraPool.end();
    globalForDb.auroraPool = undefined;
  }
}
