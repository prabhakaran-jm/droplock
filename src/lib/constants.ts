/** Fixed UUID for the seeded demo drop — stable across environments. */
export const DEMO_DROP_ID = "00000000-0000-4000-a000-000000000001";

export const DEMO_DROP = {
  id: DEMO_DROP_ID,
  name: "Aurora Launch Edition Hoodie",
  description:
    "Limited global drop — 100 units worldwide. Powered by Aurora DSQL reservation buckets.",
  price: 89,
  totalInventory: 100,
  bucketCount: 10,
  bucketCapacity: 10,
} as const;

export const MAX_OCC_RETRIES = 5;

/** Dispatched after a successful demo reset so client UI clears stale compare results. */
export const DEMO_RESET_EVENT = "droplock:demo-reset";
