export type DropStatus = "draft" | "live" | "ended";

export interface DropMetrics {
  configuredInventory: number;
  successfulPurchases: number;
  failedAttempts: number;
  oversoldUnits: number;
  reservationBucketUsed: number;
  reservationBucketSize: number;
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
