export interface DropRecord {
  id: string;
  name: string;
  description: string;
  price: number;
  totalInventory: number;
  createdAt: Date;
}

export interface ReservationBucketRecord {
  id: string;
  dropId: string;
  bucketNumber: number;
  capacity: number;
  reservedCount: number;
  createdAt: Date;
}

export interface OrderRecord {
  id: string;
  dropId: string;
  bucketId: string;
  status: string;
  createdAt: Date;
}

export interface PurchaseAttemptRecord {
  id: string;
  dropId: string;
  outcome: string;
  failureReason: string | null;
  createdAt: Date;
}

export interface CreateDropInput {
  name: string;
  description: string;
  price: number;
  totalInventory: number;
}

export interface CreateBucketInput {
  dropId: string;
  bucketNumber: number;
  capacity: number;
  reservedCount?: number;
}

export interface CreateOrderInput {
  dropId: string;
  bucketId: string;
  status: string;
}

export interface CreatePurchaseAttemptInput {
  dropId: string;
  outcome: string;
  failureReason?: string | null;
}
