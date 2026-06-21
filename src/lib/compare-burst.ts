import { runNaiveSimulation } from "./naive-simulation";
import { DEMO_DROP_ID } from "./constants";
import { warmDbPool } from "./db";
import { dropRepository } from "./repositories";
import {
  DropNotFoundError,
  resetDemoDrop,
  simulateBurst,
} from "./reservation-engine";

export class CompareNotAllowedError extends Error {
  constructor(dropId: string) {
    super(
      `Comparison demo is only available on the seeded demo drop (${DEMO_DROP_ID}). Drop ${dropId} was not modified.`,
    );
    this.name = "CompareNotAllowedError";
  }
}

export interface CompareBurstResult {
  buyers: number;
  configuredInventory: number;
  naive: {
    sold: number;
    oversoldUnits: number;
    durationMs: number;
  };
  droplock: {
    sold: number;
    rejected: number;
    oversoldUnits: number;
    conflictRetries: number;
    durationMs: number;
  };
}

export async function runCompareBurst(
  dropId: string,
  buyers: number,
): Promise<CompareBurstResult> {
  const drop = await dropRepository.findById(dropId);
  if (!drop) {
    throw new DropNotFoundError(dropId);
  }

  if (dropId !== DEMO_DROP_ID) {
    throw new CompareNotAllowedError(dropId);
  }

  const configuredInventory = drop.totalInventory;

  await warmDbPool();

  const naive = await runNaiveSimulation(dropId, configuredInventory, buyers);

  await resetDemoDrop(dropId);

  const burst = await simulateBurst(dropId, buyers, {
    buyerIdPrefix: "compare-buyer",
  });

  const rejected =
    burst.soldOut +
    burst.limitReached +
    burst.conflictExhausted +
    burst.unexpectedErrors;

  return {
    buyers,
    configuredInventory,
    naive: {
      sold: naive.sold,
      oversoldUnits: naive.oversoldUnits,
      durationMs: naive.durationMs,
    },
    droplock: {
      sold: burst.stats.successfulPurchases,
      rejected,
      oversoldUnits: burst.stats.oversoldUnits,
      conflictRetries: burst.stats.conflictRetries,
      durationMs: burst.durationMs,
    },
  };
}
