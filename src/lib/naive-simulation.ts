/**
 * UNSAFE DEMO ONLY — naive inventory reservation simulation.
 *
 * Models the common broken flash-sale pattern: concurrent buyers read a stale
 * sold count (here, an in-process cache standing in for a lagging read replica
 * or cached counter), decide purchase is allowed, then write success without
 * re-checking capacity at write time.
 *
 * This code MUST NOT be used by the real purchase path. It writes only to
 * naive_simulation_runs and naive_simulation_attempts — never orders or
 * reservation_buckets.
 */

import { query } from "./db";

export interface NaiveSimulationResult {
  sold: number;
  oversoldUnits: number;
  durationMs: number;
  runId: string;
}

async function recordAttempt(
  runId: string,
  buyerIndex: number,
  outcome: "success" | "rejected",
): Promise<void> {
  await query(
    `INSERT INTO naive_simulation_attempts (run_id, buyer_index, outcome)
     VALUES ($1, $2, $3)`,
    [runId, buyerIndex, outcome],
  );
}

export async function runNaiveSimulation(
  dropId: string,
  configuredInventory: number,
  buyers: number,
): Promise<NaiveSimulationResult> {
  const start = Date.now();

  const runResult = await query<{ id: string }>(
    `INSERT INTO naive_simulation_runs (
       drop_id, configured_inventory, buyers, sold_count, oversold_units
     )
     VALUES ($1, $2, $3, 0, 0)
     RETURNING id`,
    [dropId, configuredInventory, buyers],
  );

  const runId = runResult.rows[0].id;

  // UNSAFE: shared counter simulating a stale cached sold count under burst load.
  let cachedSoldCount = 0;

  const staleSnapshots = new Array<number>(buyers);

  await Promise.all(
    Array.from({ length: buyers }, async (_, buyerIndex) => {
      await Promise.resolve();
      staleSnapshots[buyerIndex] = cachedSoldCount;
    }),
  );

  await Promise.all(
    Array.from({ length: buyers }, async (_, buyerIndex) => {
      const staleSold = staleSnapshots[buyerIndex] ?? 0;

      if (staleSold >= configuredInventory) {
        await recordAttempt(runId, buyerIndex, "rejected");
        return;
      }

      // No capacity guard at write time — classic oversell bug.
      cachedSoldCount += 1;
      await recordAttempt(runId, buyerIndex, "success");
    }),
  );

  const sold = cachedSoldCount;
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
