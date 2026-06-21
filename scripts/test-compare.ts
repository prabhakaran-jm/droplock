import { config } from "dotenv";

config({ path: ".env.local" });

import { runCompareBurst } from "../src/lib/compare-burst";
import { closePool } from "../src/lib/db";
import { DEMO_DROP_ID } from "../src/lib/constants";

async function main() {
  const buyers = Number(process.argv[2] ?? 500);
  const result = await runCompareBurst(DEMO_DROP_ID, buyers);

  console.log(JSON.stringify(result, null, 2));

  const checks = [
    ["naive sold > inventory (oversell demo)", result.naive.oversoldUnits > 0],
    ["droplock oversold = 0", result.droplock.oversoldUnits === 0],
    [
      "droplock sold <= inventory",
      result.droplock.sold <= result.configuredInventory,
    ],
    [
      "droplock sold = inventory",
      result.droplock.sold === result.configuredInventory,
    ],
    [
      "droplock burst under 30s",
      result.droplock.durationMs < 30_000,
    ],
  ] as const;

  for (const [label, passed] of checks) {
    console.log(`${passed ? "PASS" : "WARN/FAIL"}: ${label}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => closePool());
