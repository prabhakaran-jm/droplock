import { config } from "dotenv";

config({ path: ".env.local" });

import { randomUUID } from "node:crypto";
import { attemptReservation } from "../src/lib/reservation-engine";
import { dropRepository } from "../src/lib/repositories";
import { closePool, query } from "../src/lib/db";

/**
 * Validates Phase 1 concurrency safety:
 *  1. Per-buyer limit under concurrency — N concurrent reservations, SAME buyer,
 *     DISTINCT idempotency keys, limit = 1. Expect exactly 1 confirmed.
 *  2. Idempotent double-submit — N concurrent reservations, SAME idempotency key.
 *     Expect exactly 1 order row (others replay it).
 */

const CONCURRENCY = 8;

function classify(outcome: Awaited<ReturnType<typeof attemptReservation>>) {
  if ("limitReached" in outcome && outcome.limitReached) return "limitReached";
  if ("soldOut" in outcome && outcome.soldOut) return "soldOut";
  if ("idempotentReplay" in outcome && outcome.idempotentReplay) return "replay";
  return "confirmed";
}

async function distinctOrderCount(dropId: string, buyerId: string): Promise<number> {
  const result = await query<{ count: number }>(
    `SELECT COUNT(*)::int AS count
     FROM orders
     WHERE drop_id = $1 AND buyer_id = $2 AND status = 'confirmed'`,
    [dropId, buyerId],
  );
  return result.rows[0]?.count ?? 0;
}

async function main() {
  const drop = await dropRepository.createWithBuckets({
    name: "Limit Race Test",
    description: "Throwaway drop for concurrency validation",
    price: 1,
    totalInventory: 100,
  });
  console.log(`Created test drop ${drop.id} (inventory 100, limit 1/buyer)\n`);

  // --- Test 1: per-buyer limit under concurrency ---
  const buyerId = `race-buyer-${randomUUID()}`;
  const limitResults = await Promise.allSettled(
    Array.from({ length: CONCURRENCY }, () =>
      attemptReservation(drop.id, {
        buyerId,
        idempotencyKey: randomUUID(), // distinct keys → NOT idempotency-deduped
      }),
    ),
  );

  const limitTally: Record<string, number> = {};
  let limitErrors = 0;
  for (const r of limitResults) {
    if (r.status === "rejected") {
      limitErrors++;
      continue;
    }
    const kind = classify(r.value);
    limitTally[kind] = (limitTally[kind] ?? 0) + 1;
  }
  const confirmedInDb = await distinctOrderCount(drop.id, buyerId);

  console.log("TEST 1 — per-buyer limit under concurrency");
  console.log(`  fired:            ${CONCURRENCY} (same buyer, distinct keys)`);
  console.log(`  outcomes:         ${JSON.stringify(limitTally)}`);
  console.log(`  rejected/errors:  ${limitErrors}`);
  console.log(`  confirmed in DB:  ${confirmedInDb}`);
  const test1Pass = confirmedInDb === 1;
  console.log(`  ${test1Pass ? "PASS" : "FAIL"}: exactly 1 confirmed order\n`);

  // --- Test 2: idempotent double-submit (same key) ---
  const buyerId2 = `idem-buyer-${randomUUID()}`;
  const sharedKey = randomUUID();
  const idemResults = await Promise.allSettled(
    Array.from({ length: CONCURRENCY }, () =>
      attemptReservation(drop.id, { buyerId: buyerId2, idempotencyKey: sharedKey }),
    ),
  );

  const idemTally: Record<string, number> = {};
  let idemErrors = 0;
  for (const r of idemResults) {
    if (r.status === "rejected") {
      idemErrors++;
      continue;
    }
    const kind = classify(r.value);
    idemTally[kind] = (idemTally[kind] ?? 0) + 1;
  }
  const idemOrdersInDb = await query<{ count: number }>(
    `SELECT COUNT(*)::int AS count
     FROM orders
     WHERE drop_id = $1 AND idempotency_key = $2`,
    [drop.id, sharedKey],
  );
  const idemCount = idemOrdersInDb.rows[0]?.count ?? 0;

  console.log("TEST 2 — idempotent double-submit (same key)");
  console.log(`  fired:            ${CONCURRENCY} (same buyer, same key)`);
  console.log(`  outcomes:         ${JSON.stringify(idemTally)}`);
  console.log(`  rejected/errors:  ${idemErrors}`);
  console.log(`  rows for key:     ${idemCount}`);
  const test2Pass = idemCount === 1;
  console.log(`  ${test2Pass ? "PASS" : "FAIL"}: exactly 1 order row for shared key\n`);

  // --- Cleanup ---
  await query(`DELETE FROM orders WHERE drop_id = $1`, [drop.id]);
  await query(`DELETE FROM purchase_attempts WHERE drop_id = $1`, [drop.id]);
  await query(`DELETE FROM reservation_buckets WHERE drop_id = $1`, [drop.id]);
  await query(`DELETE FROM drops WHERE id = $1`, [drop.id]);
  console.log(`Cleaned up test drop ${drop.id}`);

  if (!test1Pass || !test2Pass) {
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => closePool());
