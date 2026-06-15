import {
  applyReservedTotal,
  BUCKET_COUNT,
  createBuckets,
  deriveBucketStatus,
  findAllocationBucket,
} from "./buckets";
import type { ContentionMetrics, Drop, DropMetrics } from "./types";

const drops = new Map<string, Drop>();

function createContention(): ContentionMetrics {
  return {
    conflictRetries: 0,
    reservationConflictsResolved: 0,
    rejectedAtCapacity: 0,
  };
}

function createMetrics(inventory: number): DropMetrics {
  return {
    configuredInventory: inventory,
    successfulPurchases: 0,
    failedAttempts: 0,
    oversoldUnits: 0,
    buckets: createBuckets(inventory),
    contention: createContention(),
  };
}

function syncOversold(metrics: DropMetrics): DropMetrics {
  const oversoldUnits = Math.max(
    0,
    metrics.successfulPurchases - metrics.configuredInventory,
  );
  return { ...metrics, oversoldUnits };
}

function seedDemoDrop() {
  const id = "demo-drop-001";
  const inventory = 100;
  const successfulPurchases = 68;
  const buckets = applyReservedTotal(createBuckets(inventory), successfulPurchases);

  drops.set(id, {
    id,
    name: "Aurora Launch Edition Hoodie",
    description:
      "Limited global drop — 100 units worldwide. Powered by Aurora DSQL reservation buckets.",
    price: 89,
    status: "live",
    metrics: {
      configuredInventory: inventory,
      successfulPurchases,
      failedAttempts: 412,
      oversoldUnits: 0,
      buckets,
      contention: {
        conflictRetries: 847,
        reservationConflictsResolved: 831,
        rejectedAtCapacity: 412,
      },
    },
    createdAt: new Date().toISOString(),
  });
}

seedDemoDrop();

export function getDrop(id: string): Drop | undefined {
  return drops.get(id);
}

export function getAllDrops(): Drop[] {
  return Array.from(drops.values());
}

export function createDrop(data: {
  name: string;
  description: string;
  inventory: number;
  price: number;
}): Drop {
  const id = `drop-${Date.now().toString(36)}`;
  const drop: Drop = {
    id,
    name: data.name,
    description: data.description,
    price: data.price,
    status: "live",
    metrics: createMetrics(data.inventory),
    createdAt: new Date().toISOString(),
  };
  drops.set(id, drop);
  return drop;
}

export function updateDrop(id: string, updater: (drop: Drop) => Drop): Drop | undefined {
  const existing = drops.get(id);
  if (!existing) return undefined;
  const updated = updater(existing);
  drops.set(id, updated);
  return updated;
}

export function isInvariantPassed(metrics: DropMetrics): boolean {
  return metrics.oversoldUnits === 0;
}

export function remainingInventory(metrics: DropMetrics): number {
  return Math.max(
    0,
    metrics.configuredInventory - metrics.successfulPurchases,
  );
}

function allocatePurchase(metrics: DropMetrics): DropMetrics {
  const bucketNumber = findAllocationBucket(metrics.buckets);
  if (bucketNumber === null) {
    return metrics;
  }

  const buckets = metrics.buckets.map((bucket) => {
    if (bucket.number !== bucketNumber) return bucket;
    const reserved = bucket.reserved + 1;
    return {
      ...bucket,
      reserved,
      status: deriveBucketStatus({ ...bucket, reserved }),
    };
  });

  return {
    ...metrics,
    buckets,
    successfulPurchases: metrics.successfulPurchases + 1,
    contention: {
      ...metrics.contention,
      conflictRetries: metrics.contention.conflictRetries + 1,
      reservationConflictsResolved: metrics.contention.reservationConflictsResolved + 1,
    },
  };
}

function rejectPurchase(metrics: DropMetrics): DropMetrics {
  return {
    ...metrics,
    failedAttempts: metrics.failedAttempts + 1,
    contention: {
      ...metrics.contention,
      conflictRetries: metrics.contention.conflictRetries + 2,
      rejectedAtCapacity: metrics.contention.rejectedAtCapacity + 1,
    },
  };
}

export function applyPurchaseAttempt(metrics: DropMetrics): {
  metrics: DropMetrics;
  success: boolean;
} {
  const remaining = remainingInventory(metrics);
  if (remaining <= 0) {
    return { metrics: rejectPurchase(metrics), success: false };
  }

  const next = syncOversold(allocatePurchase(metrics));
  return { metrics: next, success: true };
}

export function applyBurstSimulation(
  metrics: DropMetrics,
  count: number,
): DropMetrics {
  const remaining = remainingInventory(metrics);
  const successes = Math.min(remaining, count);
  const rejected = count - successes;
  const newSuccessful = metrics.successfulPurchases + successes;

  const provisional = applyReservedTotal(metrics.buckets, newSuccessful);
  const partial = provisional.find(
    (b) => b.reserved > 0 && b.reserved < b.capacity,
  );
  const drainingBucket =
    partial && rejected > 0 ? partial.number : undefined;

  return syncOversold({
    ...metrics,
    successfulPurchases: newSuccessful,
    failedAttempts: metrics.failedAttempts + rejected,
    buckets: applyReservedTotal(metrics.buckets, newSuccessful, drainingBucket),
    contention: {
      conflictRetries:
        metrics.contention.conflictRetries + Math.floor(count * 0.34),
      reservationConflictsResolved:
        metrics.contention.reservationConflictsResolved +
        Math.floor(count * 0.31),
      rejectedAtCapacity: metrics.contention.rejectedAtCapacity + rejected,
    },
  });
}

export { BUCKET_COUNT };
