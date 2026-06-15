import type { BucketStatus, ReservationBucket } from "./types";

export const BUCKET_COUNT = 10;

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

export function createBuckets(inventory: number, count = BUCKET_COUNT): ReservationBucket[] {
  const capacity = Math.ceil(inventory / count);
  return Array.from({ length: count }, (_, i) => ({
    number: i + 1,
    capacity,
    reserved: 0,
    status: "available" as BucketStatus,
  }));
}

export function applyReservedTotal(
  buckets: ReservationBucket[],
  totalReserved: number,
  drainingBucketNumber?: number,
): ReservationBucket[] {
  let remaining = totalReserved;
  return buckets.map((bucket) => {
    const reserved = Math.min(bucket.capacity, remaining);
    remaining -= reserved;
    return {
      ...bucket,
      reserved,
      status: deriveBucketStatus({ ...bucket, reserved }, drainingBucketNumber),
    };
  });
}

export function findAllocationBucket(buckets: ReservationBucket[]): number | null {
  const available = buckets.filter((b) => b.reserved < b.capacity);
  if (available.length === 0) return null;
  return available.reduce((best, b) =>
    b.reserved < best.reserved ? b : best,
  ).number;
}
