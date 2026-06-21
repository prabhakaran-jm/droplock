import type { PoolClient } from "pg";
import { MAX_OCC_RETRIES } from "./constants";
import { resolveBurstConcurrency, runSettledInBatches } from "./burst-batch";
import { cleanupNaiveRunsForDrop } from "./naive-simulation";
import { query, withTransaction } from "./db";
import { deriveBucketStatus } from "./buckets";
import { bucketRepository, dropRepository } from "./repositories";
import type { ReservationBucket } from "./types";

export interface DropStats {
  configuredInventory: number;
  successfulPurchases: number;
  failedAttempts: number;
  remainingInventory: number;
  oversoldUnits: number;
  conflictRetries: number;
}

export interface ReservationOptions {
  idempotencyKey?: string | null;
  buyerId?: string | null;
}

export interface PurchaseSuccess {
  soldOut: false;
  orderId: string;
  bucketId: string;
  occRetries: number;
  idempotentReplay?: boolean;
}

export interface PurchaseSoldOut {
  soldOut: true;
  occRetries: number;
}

export interface PurchaseLimitReached {
  limitReached: true;
  occRetries: number;
}

export type PurchaseOutcome =
  | PurchaseSuccess
  | PurchaseSoldOut
  | PurchaseLimitReached;

interface BucketRow {
  id: string;
  bucket_number: number;
  capacity: number;
  reserved_count: number;
}

interface ExistingOrderRow {
  id: string;
  bucket_id: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoffMs(attempt: number): number {
  return Math.min(150, 15 * 2 ** attempt);
}

export function isOccConflict(error: unknown): boolean {
  if (!(error instanceof Error)) return false;

  const pgError = error as Error & { code?: string };
  if (pgError.code === "40001" || pgError.code === "40P01") return true;

  const message = pgError.message.toLowerCase();
  return (
    message.includes("conflict") ||
    message.includes("serialization") ||
    message.includes("concurrent") ||
    message.includes("optimistic")
  );
}

export function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (error as Error & { code?: string }).code === "23505";
}

export function isConflictExhaustedError(error: unknown): boolean {
  if (error instanceof OccConflictError) return true;
  if (isOccConflict(error)) return true;
  if (error instanceof Error) {
    return error.message.toLowerCase().includes("maximum occ retries");
  }
  return false;
}

export class OccConflictError extends Error {
  constructor(message = "Optimistic concurrency conflict") {
    super(message);
    this.name = "OccConflictError";
  }
}

export class DropNotFoundError extends Error {
  constructor(dropId: string) {
    super(`Drop not found: ${dropId}`);
    this.name = "DropNotFoundError";
  }
}

async function fetchOrderByIdempotencyKeyFromDb(
  dropId: string,
  idempotencyKey: string,
): Promise<ExistingOrderRow | null> {
  const result = await query<ExistingOrderRow>(
    `SELECT id, bucket_id
     FROM orders
     WHERE drop_id = $1 AND idempotency_key = $2 AND status = 'confirmed'
     LIMIT 1`,
    [dropId, idempotencyKey],
  );

  return result.rows[0] ?? null;
}

async function fetchOrderByIdempotencyKey(
  client: PoolClient,
  dropId: string,
  idempotencyKey: string,
): Promise<ExistingOrderRow | null> {
  const result = await client.query<ExistingOrderRow>(
    `SELECT id, bucket_id
     FROM orders
     WHERE drop_id = $1 AND idempotency_key = $2 AND status = 'confirmed'
     LIMIT 1`,
    [dropId, idempotencyKey],
  );

  return result.rows[0] ?? null;
}

async function insertPurchaseAttempt(
  client: PoolClient,
  params: {
    dropId: string;
    outcome: string;
    failureReason: string | null;
    occRetries: number;
    idempotencyKey: string | null;
    buyerId: string | null;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO purchase_attempts (
       drop_id, outcome, failure_reason, occ_retries, idempotency_key, buyer_id
     )
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      params.dropId,
      params.outcome,
      params.failureReason,
      params.occRetries,
      params.idempotencyKey,
      params.buyerId,
    ],
  );
}

async function executeReservation(
  client: PoolClient,
  dropId: string,
  occRetries: number,
  options: ReservationOptions,
): Promise<PurchaseOutcome> {
  const { idempotencyKey = null, buyerId = null } = options;

  const dropResult = await client.query<{ id: string; purchase_limit_per_buyer: number | null }>(
    `SELECT id, purchase_limit_per_buyer
     FROM drops
     WHERE id = $1`,
    [dropId],
  );

  if (dropResult.rowCount === 0) {
    throw new DropNotFoundError(dropId);
  }

  const purchaseLimitPerBuyer = dropResult.rows[0].purchase_limit_per_buyer ?? 1;

  if (idempotencyKey) {
    const existing = await fetchOrderByIdempotencyKey(
      client,
      dropId,
      idempotencyKey,
    );
    if (existing) {
      return {
        soldOut: false,
        orderId: existing.id,
        bucketId: existing.bucket_id,
        occRetries,
        idempotentReplay: true,
      };
    }
  }

  if (buyerId) {
    const buyerCountResult = await client.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM orders
       WHERE drop_id = $1 AND buyer_id = $2 AND status = 'confirmed'`,
      [dropId, buyerId],
    );
    const buyerOrderCount = buyerCountResult.rows[0]?.count ?? 0;

    if (buyerOrderCount >= purchaseLimitPerBuyer) {
      await insertPurchaseAttempt(client, {
        dropId,
        outcome: "failed",
        failureReason: "limit_reached",
        occRetries,
        idempotencyKey,
        buyerId,
      });
      return { limitReached: true, occRetries };
    }
  }

  const bucketResult = await client.query<BucketRow>(
    `SELECT id, bucket_number, capacity, reserved_count
     FROM reservation_buckets
     WHERE drop_id = $1 AND reserved_count < capacity
     ORDER BY random()
     LIMIT 1`,
    [dropId],
  );

  const bucket = bucketResult.rows[0];

  if (!bucket) {
    await insertPurchaseAttempt(client, {
      dropId,
      outcome: "failed",
      failureReason: "sold_out",
      occRetries,
      idempotencyKey,
      buyerId,
    });
    return { soldOut: true, occRetries };
  }

  const updateResult = await client.query<{ id: string }>(
    `UPDATE reservation_buckets
     SET reserved_count = reserved_count + 1
     WHERE id = $1 AND reserved_count < capacity
     RETURNING id`,
    [bucket.id],
  );

  if (updateResult.rowCount === 0) {
    throw new OccConflictError("Bucket capacity reached during reservation");
  }

  const orderResult = await client.query<{ id: string }>(
    `INSERT INTO orders (drop_id, bucket_id, status, idempotency_key, buyer_id)
     VALUES ($1, $2, 'confirmed', $3, $4)
     RETURNING id`,
    [dropId, bucket.id, idempotencyKey, buyerId],
  );

  await insertPurchaseAttempt(client, {
    dropId,
    outcome: "success",
    failureReason: null,
    occRetries,
    idempotencyKey,
    buyerId,
  });

  return {
    soldOut: false,
    orderId: orderResult.rows[0].id,
    bucketId: bucket.id,
    occRetries,
  };
}

export async function attemptReservation(
  dropId: string,
  options: ReservationOptions = {},
): Promise<PurchaseOutcome> {
  let occRetries = 0;

  for (let attempt = 0; attempt < MAX_OCC_RETRIES; attempt++) {
    if (attempt > 0) {
      occRetries = attempt;
      console.log(
        `[reservation] OCC retry ${occRetries} for drop ${dropId}`,
      );
      await sleep(backoffMs(attempt));
    }

    try {
      return await withTransaction((client) =>
        executeReservation(client, dropId, occRetries, options),
      );
    } catch (error) {
      if (error instanceof DropNotFoundError) {
        throw error;
      }

      if (
        isUniqueViolation(error) &&
        options.idempotencyKey
      ) {
        const existing = await fetchOrderByIdempotencyKeyFromDb(
          dropId,
          options.idempotencyKey,
        );
        if (existing) {
          return {
            soldOut: false,
            orderId: existing.id,
            bucketId: existing.bucket_id,
            occRetries,
            idempotentReplay: true,
          };
        }
      }

      if (error instanceof OccConflictError || isOccConflict(error)) {
        if (attempt === MAX_OCC_RETRIES - 1) {
          console.error(
            `[reservation] Max OCC retries (${MAX_OCC_RETRIES}) exceeded for drop ${dropId}`,
          );
          throw error;
        }
        continue;
      }

      throw error;
    }
  }

  throw new Error("Reservation failed after maximum OCC retries");
}

export async function getDropStats(dropId: string): Promise<DropStats | null> {
  const drop = await dropRepository.findById(dropId);
  if (!drop) return null;

  const [ordersResult, failedResult, retriesResult] = await Promise.all([
    query<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM orders WHERE drop_id = $1`,
      [dropId],
    ),
    query<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM purchase_attempts
       WHERE drop_id = $1 AND outcome = 'failed'`,
      [dropId],
    ),
    query<{ total: number }>(
      `SELECT COALESCE(SUM(occ_retries), 0)::int AS total
       FROM purchase_attempts
       WHERE drop_id = $1`,
      [dropId],
    ),
  ]);

  const configuredInventory = drop.totalInventory;
  const successfulPurchases = ordersResult.rows[0]?.count ?? 0;
  const failedAttempts = failedResult.rows[0]?.count ?? 0;
  const conflictRetries = retriesResult.rows[0]?.total ?? 0;
  const remainingInventory = Math.max(
    0,
    configuredInventory - successfulPurchases,
  );
  const oversoldUnits = Math.max(
    0,
    successfulPurchases - configuredInventory,
  );

  return {
    configuredInventory,
    successfulPurchases,
    failedAttempts,
    remainingInventory,
    oversoldUnits,
    conflictRetries,
  };
}

export async function getDropBuckets(
  dropId: string,
): Promise<ReservationBucket[]> {
  const records = await bucketRepository.findByDropId(dropId);

  return records.map((record) => {
    const bucket: ReservationBucket = {
      number: record.bucketNumber,
      capacity: record.capacity,
      reserved: record.reservedCount,
      status: "available",
    };
    return {
      ...bucket,
      status: deriveBucketStatus(bucket),
    };
  });
}

export async function getRejectedAtCapacityCount(
  dropId: string,
): Promise<number> {
  const result = await query<{ count: number }>(
    `SELECT COUNT(*)::int AS count
     FROM purchase_attempts
     WHERE drop_id = $1 AND outcome = 'failed' AND failure_reason = 'sold_out'`,
    [dropId],
  );
  return result.rows[0]?.count ?? 0;
}

export interface SimulateBurstResult {
  buyers: number;
  succeeded: number;
  failed: number;
  soldOut: number;
  limitReached: number;
  conflictExhausted: number;
  unexpectedErrors: number;
  durationMs: number;
  stats: DropStats;
}

export async function simulateBurst(
  dropId: string,
  buyers: number,
  options?: { buyerIdPrefix?: string },
): Promise<SimulateBurstResult> {
  const buyerIdPrefix = options?.buyerIdPrefix ?? "sim-buyer";
  const start = Date.now();

  const results = await runSettledInBatches(buyers, resolveBurstConcurrency(), (index) =>
    attemptReservation(dropId, { buyerId: `${buyerIdPrefix}-${index}` }),
  );

  let succeeded = 0;
  let soldOut = 0;
  let limitReached = 0;
  let conflictExhausted = 0;
  let unexpectedErrors = 0;

  for (const result of results) {
    if (result.status === "rejected") {
      if (isConflictExhaustedError(result.reason)) {
        conflictExhausted++;
      } else {
        unexpectedErrors++;
      }
      continue;
    }

    const outcome = result.value;
    if ("limitReached" in outcome && outcome.limitReached) {
      limitReached++;
    } else if ("soldOut" in outcome && outcome.soldOut) {
      soldOut++;
    } else {
      succeeded++;
    }
  }

  const stats = await getDropStats(dropId);
  if (!stats) {
    throw new DropNotFoundError(dropId);
  }

  return {
    buyers,
    succeeded,
    failed: soldOut + limitReached + conflictExhausted + unexpectedErrors,
    soldOut,
    limitReached,
    conflictExhausted,
    unexpectedErrors,
    durationMs: Date.now() - start,
    stats,
  };
}

export async function resetDemoDrop(dropId: string): Promise<DropStats> {
  const drop = await dropRepository.findById(dropId);
  if (!drop) {
    throw new DropNotFoundError(dropId);
  }

  await withTransaction(async (client) => {
    await client.query(`DELETE FROM orders WHERE drop_id = $1`, [dropId]);
    await client.query(`DELETE FROM purchase_attempts WHERE drop_id = $1`, [
      dropId,
    ]);
    await client.query(
      `UPDATE reservation_buckets SET reserved_count = 0 WHERE drop_id = $1`,
      [dropId],
    );
  });

  await cleanupNaiveRunsForDrop(dropId);

  const stats = await getDropStats(dropId);
  if (!stats) {
    throw new DropNotFoundError(dropId);
  }

  return stats;
}
