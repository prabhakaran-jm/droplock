import type { Drop, DropMetrics } from "./types";

const drops = new Map<string, Drop>();

function createMetrics(inventory: number): DropMetrics {
  const bucketSize = Math.max(10, Math.ceil(inventory * 0.15));
  return {
    configuredInventory: inventory,
    successfulPurchases: 0,
    failedAttempts: 0,
    oversoldUnits: 0,
    reservationBucketUsed: 0,
    reservationBucketSize: bucketSize,
  };
}

function seedDemoDrop() {
  const id = "demo-drop-001";
  drops.set(id, {
    id,
    name: "Aurora Launch Edition Hoodie",
    description:
      "Limited global drop — 100 units worldwide. Powered by Aurora DSQL reservation buckets.",
    price: 89,
    status: "live",
    metrics: {
      configuredInventory: 100,
      successfulPurchases: 42,
      failedAttempts: 18,
      oversoldUnits: 0,
      reservationBucketUsed: 8,
      reservationBucketSize: 15,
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
