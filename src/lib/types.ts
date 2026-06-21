export type BucketStatus = "available" | "full" | "draining";

export interface ReservationBucket {
  number: number;
  capacity: number;
  reserved: number;
  status: BucketStatus;
}

export interface ContentionMetrics {
  conflictRetries: number;
  reservationConflictsResolved: number;
  rejectedAtCapacity: number;
}

export interface DropMetrics {
  configuredInventory: number;
  successfulPurchases: number;
  failedAttempts: number;
  oversoldUnits: number;
  buckets: ReservationBucket[];
  contention: ContentionMetrics;
}
