import { query } from "../db";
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
}

export const dropRepository = new DropRepository();
