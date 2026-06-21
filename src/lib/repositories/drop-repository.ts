import { BUCKET_COUNT, computeBucketCapacities } from "../buckets";
import { query, withTransaction } from "../db";
import type { CreateDropInput, DropRecord } from "../db/types";

interface DropRow {
  id: string;
  name: string;
  description: string;
  price: string;
  total_inventory: number;
  created_at: Date;
}

function mapDrop(row: DropRow): DropRecord {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    totalInventory: row.total_inventory,
    createdAt: row.created_at,
  };
}

export class DropRepository {
  async create(input: CreateDropInput): Promise<DropRecord> {
    const result = await query<DropRow>(
      `INSERT INTO drops (name, description, price, total_inventory)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, description, price, total_inventory, created_at`,
      [input.name, input.description, input.price, input.totalInventory],
    );

    return mapDrop(result.rows[0]);
  }

  async findById(id: string): Promise<DropRecord | null> {
    const result = await query<DropRow>(
      `SELECT id, name, description, price, total_inventory, created_at
       FROM drops
       WHERE id = $1`,
      [id],
    );

    const row = result.rows[0];
    return row ? mapDrop(row) : null;
  }

  async findAll(): Promise<DropRecord[]> {
    const result = await query<DropRow>(
      `SELECT id, name, description, price, total_inventory, created_at
       FROM drops
       ORDER BY created_at DESC`,
    );

    return result.rows.map(mapDrop);
  }

  async createWithBuckets(
    input: CreateDropInput,
    bucketCount = BUCKET_COUNT,
  ): Promise<DropRecord> {
    const capacities = computeBucketCapacities(input.totalInventory, bucketCount);

    return withTransaction(async (client) => {
      const dropResult = await client.query<DropRow>(
        `INSERT INTO drops (name, description, price, total_inventory)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, description, price, total_inventory, created_at`,
        [input.name, input.description, input.price, input.totalInventory],
      );

      const drop = mapDrop(dropResult.rows[0]);

      for (let index = 0; index < capacities.length; index++) {
        await client.query(
          `INSERT INTO reservation_buckets (drop_id, bucket_number, capacity, reserved_count)
           VALUES ($1, $2, $3, 0)`,
          [drop.id, index + 1, capacities[index]],
        );
      }

      return drop;
    });
  }
}

export const dropRepository = new DropRepository();
