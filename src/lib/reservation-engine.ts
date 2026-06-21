import type { PoolClient } from "pg";
import { MAX_OCC_RETRIES } from "./constants";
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

export interface PurchaseSuccess {
  soldOut: false;
  orderId: string;
  bucketId: string;
  occRetries: number;
}

export interface PurchaseSoldOut {
  soldOut: true;
  occRetries: number;
}

export type PurchaseOutcome = PurchaseSuccess | PurchaseSoldOut;

interface BucketRow {
  id: string;
  bucket_number: number;
  capacity: number;
  reserved_count: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoffMs(attempt: number): number {
  return Math.min(1000, 50 * 2 ** attempt);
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

export class OccConflictError extends Error {
  constructor(message = "Optimistic concurrency conflict") {
    super(message);
    this.name = "OccConflictError";
  }
}

async function executeReservation(
  client: PoolClient,
  dropId: string,
  occRetries: number,
): Promise<PurchaseOutcome> {
  const dropResult = await client.query<{ id: string }>(
    `SELECT id FROM drops WHERE id = $1`,
    [dropId],
  );

  if (dropResult.rowCount === 0) {
    throw new DropNotFoundError(dropId);
  }

  const bucketResult = await client.query<BucketRow>(
    `SELECT id, bucket_number, capacity, reserved_count
     FROM reservation_buckets
     WHERE drop_id = $1 AND reserved_count < capacity
     ORDER BY bucket_number ASC
     LIMIT 1`,
    [dropId],
  );

  const bucket = bucketResult.rows[0];

  if (!bucket) {
    await client.query(
      `INSERT INTO purchase_attempts (drop_id, outcome, failure_reason, occ_retries)
       VALUES ($1, 'failed', 'sold_out', $2)`,
      [dropId, occRetries],
    );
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
    `INSERT INTO orders (drop_id, bucket_id, status)
     VALUES ($1, $2, 'confirmed')
     RETURNING id`,
    [dropId, bucket.id],
  );

  await client.query(
    `INSERT INTO purchase_attempts (drop_id, outcome, failure_reason, occ_retries)
     VALUES ($1, 'success', NULL, $2)`,
    [dropId, occRetries],
  );

  return {
    soldOut: false,
    orderId: orderResult.rows[0].id,
    bucketId: bucket.id,
    occRetries,
  };
}

export class DropNotFoundError extends Error {
  constructor(dropId: string) {
    super(`Drop not found: ${dropId}`);
    this.name = "DropNotFoundError";
  }
}

export async function attemptReservation(
  dropId: string,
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
        executeReservation(client, dropId, occRetries),
      );
    } catch (error) {
      if (error instanceof DropNotFoundError) {
        throw error;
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
  errors: number;
  durationMs: number;
  stats: DropStats;
}

export async function simulateBurst(
  dropId: string,
  buyers: number,
): Promise<SimulateBurstResult> {
  const start = Date.now();

  const results = await Promise.allSettled(
    Array.from({ length: buyers }, () => attemptReservation(dropId)),
  );

  let succeeded = 0;
  let soldOut = 0;
  let errors = 0;

  for (const result of results) {
    if (result.status === "rejected") {
      errors++;
      continue;
    }

    if (result.value.soldOut) {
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
    failed: soldOut + errors,
    soldOut,
    errors,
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

  const stats = await getDropStats(dropId);
  if (!stats) {
    throw new DropNotFoundError(dropId);
  }

  return stats;
}
