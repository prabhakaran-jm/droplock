import { query } from "../db";
import type {
  CreateBucketInput,
  ReservationBucketRecord,
} from "../db/types";

interface BucketRow {
  id: string;
  drop_id: string;
  bucket_number: number;
  capacity: number;
  reserved_count: number;
  created_at: Date;
}

function mapBucket(row: BucketRow): ReservationBucketRecord {
  return {
    id: row.id,
    dropId: row.drop_id,
    bucketNumber: row.bucket_number,
    capacity: row.capacity,
    reservedCount: row.reserved_count,
    createdAt: row.created_at,
  };
}

export class BucketRepository {
  async create(input: CreateBucketInput): Promise<ReservationBucketRecord> {
    const result = await query<BucketRow>(
      `INSERT INTO reservation_buckets (drop_id, bucket_number, capacity, reserved_count)
       VALUES ($1, $2, $3, $4)
       RETURNING id, drop_id, bucket_number, capacity, reserved_count, created_at`,
      [
        input.dropId,
        input.bucketNumber,
        input.capacity,
        input.reservedCount ?? 0,
      ],
    );

    return mapBucket(result.rows[0]);
  }

  async createMany(
    inputs: CreateBucketInput[],
  ): Promise<ReservationBucketRecord[]> {
    const buckets: ReservationBucketRecord[] = [];

    for (const input of inputs) {
      buckets.push(await this.create(input));
    }

    return buckets;
  }

  async findById(id: string): Promise<ReservationBucketRecord | null> {
    const result = await query<BucketRow>(
      `SELECT id, drop_id, bucket_number, capacity, reserved_count, created_at
       FROM reservation_buckets
       WHERE id = $1`,
      [id],
    );

    const row = result.rows[0];
    return row ? mapBucket(row) : null;
  }

  async findByDropId(dropId: string): Promise<ReservationBucketRecord[]> {
    const result = await query<BucketRow>(
      `SELECT id, drop_id, bucket_number, capacity, reserved_count, created_at
       FROM reservation_buckets
       WHERE drop_id = $1
       ORDER BY bucket_number ASC`,
      [dropId],
    );

    return result.rows.map(mapBucket);
  }
}

export const bucketRepository = new BucketRepository();
