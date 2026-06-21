import { AuroraDSQLPool } from "@aws/aurora-dsql-node-postgres-connector";
import type { PoolClient, QueryResult, QueryResultRow } from "pg";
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
  const host = process.env.AURORA_DSQL_HOST ?? process.env.DSQL_HOST;
  if (!host) {
    throw new Error(
      "Missing Aurora DSQL host. Set AURORA_DSQL_HOST or DSQL_HOST.",
    );
  }

  return {
    host,
    user: process.env.AURORA_DSQL_USER ?? process.env.DSQL_USER ?? "admin",
    database: process.env.AURORA_DSQL_DATABASE ?? process.env.DSQL_DATABASE,
    region: process.env.AURORA_DSQL_REGION ?? process.env.AWS_REGION,
    port: process.env.AURORA_DSQL_PORT
      ? Number(process.env.AURORA_DSQL_PORT)
      : undefined,
  };
}

export function getDbConfig(): DbConfig {
  return readDbConfig();
}

export function getPool(): AuroraDSQLPool {
  if (!globalForDb.auroraPool) {
    const config = readDbConfig();

    globalForDb.auroraPool = new AuroraDSQLPool({
      host: config.host,
      user: config.user,
      ...(config.database ? { database: config.database } : {}),
      ...(config.region ? { region: config.region } : {}),
      ...(config.port ? { port: config.port } : {}),
      max: Number(process.env.AURORA_DSQL_POOL_MAX ?? 30),
      idleTimeoutMillis: 60_000,
    });
  }

  return globalForDb.auroraPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();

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

export async function closePool(): Promise<void> {
  if (globalForDb.auroraPool) {
    await globalForDb.auroraPool.end();
    globalForDb.auroraPool = undefined;
  }
}
