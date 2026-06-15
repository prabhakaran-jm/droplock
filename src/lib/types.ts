export type DropStatus = "draft" | "live" | "ended";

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

export interface Drop {
  id: string;
  name: string;
  description: string;
  price: number;
  status: DropStatus;
  metrics: DropMetrics;
  createdAt: string;
}

export interface PurchaseResult {
  success: boolean;
  message: string;
  drop: Drop;
}

export interface SimulationResult {
  attempted: number;
  succeeded: number;
  rejected: number;
  drop: Drop;
}
