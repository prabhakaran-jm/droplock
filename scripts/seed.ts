import { config } from "dotenv";
import { resolve } from "path";
import { DEMO_DROP } from "../src/lib/constants";

config({ path: resolve(process.cwd(), ".env.local") });
config({ path: resolve(process.cwd(), ".env") });

async function main() {
  const { closePool, query } = await import("../src/lib/db");
  const { dropRepository } = await import("../src/lib/repositories");

  console.log("Seeding Aurora DSQL demo drop...");

  const existing = await dropRepository.findById(DEMO_DROP.id);
  if (existing) {
    console.log(`Demo drop already exists (${DEMO_DROP.id}) — skipping seed.`);
    await closePool();
    return;
  }

  await query(
    `INSERT INTO drops (id, name, description, price, total_inventory)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      DEMO_DROP.id,
      DEMO_DROP.name,
      DEMO_DROP.description,
      DEMO_DROP.price,
      DEMO_DROP.totalInventory,
    ],
  );

  for (let bucketNumber = 1; bucketNumber <= DEMO_DROP.bucketCount; bucketNumber++) {
    await query(
      `INSERT INTO reservation_buckets (drop_id, bucket_number, capacity, reserved_count)
       VALUES ($1, $2, $3, 0)`,
      [DEMO_DROP.id, bucketNumber, DEMO_DROP.bucketCapacity],
    );
  }

  console.log(`Seeded demo drop ${DEMO_DROP.id}`);
  console.log(`  Inventory: ${DEMO_DROP.totalInventory}`);
  console.log(
    `  Buckets: ${DEMO_DROP.bucketCount} × capacity ${DEMO_DROP.bucketCapacity}`,
  );

  await closePool();
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
