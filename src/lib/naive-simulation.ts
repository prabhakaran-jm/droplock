/**
 * UNSAFE DEMO ONLY — naive inventory reservation simulation.
 *
 * Models the common broken flash-sale pattern against Aurora DSQL:
 * 1. Read current sold count (no lock, no shard guard).
 * 2. Decide purchase is allowed from that stale snapshot.
 * 3. INSERT a confirmed order without conditional capacity enforcement.
 *
 * This code MUST NOT be used by the real purchase path. It writes only to
 * naive_simulation_* and naive_orders — never orders or reservation_buckets.
 */

import {
  deleteNaiveSimulationAttemptsForRun,
  query,
  withTransaction,
} from "./db";

export interface NaiveSimulationResult {
  sold: number;
  oversoldUnits: number;
  durationMs: number;
  runId: string;
}

const NAIVE_DB_RETRY_MAX = 4;

function isSerializationConflict(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = (error as Error & { code?: string }).code;
  return code === "40001" || code === "40P01";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function cleanupNaiveRunsForDrop(dropId: string): Promise<void> {
  const runs = await query<{ id: string }>(
    `SELECT id FROM naive_simulation_runs WHERE drop_id = $1`,
    [dropId],
  );

  for (const run of runs.rows) {
    await deleteNaiveSimulationAttemptsForRun(run.id);
    await query(`DELETE FROM naive_orders WHERE run_id = $1`, [run.id]);
  }

  await query(`DELETE FROM naive_simulation_runs WHERE drop_id = $1`, [dropId]);
}

async function naivePurchaseAttempt(
  runId: string,
  configuredInventory: number,
  buyerIndex: number,
): Promise<"success" | "rejected"> {
  return withTransaction(async (client) => {
    const countResult = await client.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM naive_orders
       WHERE run_id = $1`,
      [runId],
    );

    const soldCount = countResult.rows[0]?.count ?? 0;

    if (soldCount >= configuredInventory) {
      await client.query(
        `INSERT INTO naive_simulation_attempts (run_id, buyer_index, outcome)
         VALUES ($1, $2, 'rejected')`,
        [runId, buyerIndex],
      );
      return "rejected";
    }

    // UNSAFE: insert based on stale read — no WHERE guard on global capacity.
    await client.query(
      `INSERT INTO naive_orders (run_id, buyer_index)
       VALUES ($1, $2)`,
      [runId, buyerIndex],
    );

    await client.query(
      `INSERT INTO naive_simulation_attempts (run_id, buyer_index, outcome)
       VALUES ($1, $2, 'success')`,
      [runId, buyerIndex],
    );

    return "success";
  });
}

async function naivePurchaseAttemptWithDbRetry(
  runId: string,
  configuredInventory: number,
  buyerIndex: number,
): Promise<"success" | "rejected"> {
  for (let attempt = 0; attempt < NAIVE_DB_RETRY_MAX; attempt++) {
    if (attempt > 0) {
      await sleep(20 * attempt);
    }

    try {
      return await naivePurchaseAttempt(runId, configuredInventory, buyerIndex);
    } catch (error) {
      if (isSerializationConflict(error) && attempt < NAIVE_DB_RETRY_MAX - 1) {
        continue;
      }
      throw error;
    }
  }

  throw new Error("Naive demo attempt failed after DB conflict retries");
}

export async function runNaiveSimulation(
  dropId: string,
  configuredInventory: number,
  buyers: number,
): Promise<NaiveSimulationResult> {
  const start = Date.now();

  await cleanupNaiveRunsForDrop(dropId);

  const runResult = await query<{ id: string }>(
    `INSERT INTO naive_simulation_runs (
       drop_id, configured_inventory, buyers, sold_count, oversold_units
     )
     VALUES ($1, $2, $3, 0, 0)
     RETURNING id`,
    [dropId, configuredInventory, buyers],
  );

  const runId = runResult.rows[0].id;

  // Naive demo needs full concurrency to expose stale-read overselling.
  // DropLock uses batched bursts on OIDC; naive intentionally does not.
  await Promise.allSettled(
    Array.from({ length: buyers }, (_, buyerIndex) =>
      naivePurchaseAttemptWithDbRetry(runId, configuredInventory, buyerIndex),
    ),
  );

  const soldResult = await query<{ count: number }>(
    `SELECT COUNT(*)::int AS count
     FROM naive_orders
     WHERE run_id = $1`,
    [runId],
  );

  const sold = soldResult.rows[0]?.count ?? 0;
  const oversoldUnits = Math.max(0, sold - configuredInventory);
  const durationMs = Date.now() - start;

  await query(
    `UPDATE naive_simulation_runs
     SET sold_count = $2, oversold_units = $3, duration_ms = $4
     WHERE id = $1`,
    [runId, sold, oversoldUnits, durationMs],
  );

  return { sold, oversoldUnits, durationMs, runId };
}
