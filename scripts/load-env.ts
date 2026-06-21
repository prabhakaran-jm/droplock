import { config } from "dotenv";
import { resolve } from "path";

/** Load `.env.local` (dev) or `.env.production.local` (prod seed) when `--prod` is passed. */
export function loadScriptEnv(): "local" | "production" {
  const isProd = process.argv.includes("--prod");
  const envFile = isProd ? ".env.production.local" : ".env.local";
  const target = isProd ? "production" : "local";

  config({ path: resolve(process.cwd(), envFile) });
  config({ path: resolve(process.cwd(), ".env") });

  console.log(`Using ${envFile} (${target} cluster)`);
  return target;
}
