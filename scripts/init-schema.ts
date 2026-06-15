import { config } from "dotenv";
import { resolve } from "path";

config({ path: resolve(process.cwd(), ".env.local") });
config({ path: resolve(process.cwd(), ".env") });

async function main() {
  const { closePool, initializeSchema } = await import("../src/lib/db");

  console.log("Initializing Aurora DSQL schema...");
  await initializeSchema();
  console.log("Schema initialized successfully.");
  await closePool();
}

main().catch((error) => {
  console.error("Schema initialization failed:", error);
  process.exit(1);
});
