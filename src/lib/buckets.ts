import type { BucketStatus, ReservationBucket } from "./types";

export const BUCKET_COUNT = 10;

export function computeBucketCapacities(
  totalInventory: number,
  bucketCount = BUCKET_COUNT,
): number[] {
  // Never create more buckets than units — zero-capacity buckets violate
  // the reservation_buckets CHECK (capacity > 0) constraint.
  const effectiveBuckets = Math.max(1, Math.min(bucketCount, totalInventory));
  const base = Math.floor(totalInventory / effectiveBuckets);
  const remainder = totalInventory % effectiveBuckets;

  return Array.from({ length: effectiveBuckets }, (_, index) =>
    index < remainder ? base + 1 : base,
  );
}

export function bucketUtilization(bucket: ReservationBucket): number {
  if (bucket.capacity === 0) return 0;
  return Math.round((bucket.reserved / bucket.capacity) * 100);
}

export function deriveBucketStatus(
  bucket: ReservationBucket,
  drainingBucketNumber?: number,
): BucketStatus {
  if (bucket.reserved >= bucket.capacity) return "full";
  if (drainingBucketNumber === bucket.number) return "draining";
  return "available";
}
