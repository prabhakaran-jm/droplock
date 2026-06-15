import { query } from "../db";
import type { CreateOrderInput, OrderRecord } from "../db/types";

interface OrderRow {
  id: string;
  drop_id: string;
  bucket_id: string;
  status: string;
  created_at: Date;
}

function mapOrder(row: OrderRow): OrderRecord {
  return {
    id: row.id,
    dropId: row.drop_id,
    bucketId: row.bucket_id,
    status: row.status,
    createdAt: row.created_at,
  };
}

export class OrderRepository {
  async create(input: CreateOrderInput): Promise<OrderRecord> {
    const result = await query<OrderRow>(
      `INSERT INTO orders (drop_id, bucket_id, status)
       VALUES ($1, $2, $3)
       RETURNING id, drop_id, bucket_id, status, created_at`,
      [input.dropId, input.bucketId, input.status],
    );

    return mapOrder(result.rows[0]);
  }

  async findById(id: string): Promise<OrderRecord | null> {
    const result = await query<OrderRow>(
      `SELECT id, drop_id, bucket_id, status, created_at
       FROM orders
       WHERE id = $1`,
      [id],
    );

    const row = result.rows[0];
    return row ? mapOrder(row) : null;
  }

  async findByDropId(dropId: string): Promise<OrderRecord[]> {
    const result = await query<OrderRow>(
      `SELECT id, drop_id, bucket_id, status, created_at
       FROM orders
       WHERE drop_id = $1
       ORDER BY created_at DESC`,
      [dropId],
    );

    return result.rows.map(mapOrder);
  }

  async findByBucketId(bucketId: string): Promise<OrderRecord[]> {
    const result = await query<OrderRow>(
      `SELECT id, drop_id, bucket_id, status, created_at
       FROM orders
       WHERE bucket_id = $1
       ORDER BY created_at DESC`,
      [bucketId],
    );

    return result.rows.map(mapOrder);
  }
}

export const orderRepository = new OrderRepository();
