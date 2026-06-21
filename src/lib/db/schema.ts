/**
 * Aurora DSQL DDL statements.
 * Each statement must run in its own transaction (DSQL requirement).
 */
export const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS drops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    total_inventory INTEGER NOT NULL CHECK (total_inventory > 0),
    purchase_limit_per_buyer INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS reservation_buckets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    drop_id UUID NOT NULL,
    bucket_number INTEGER NOT NULL CHECK (bucket_number > 0),
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    reserved_count INTEGER NOT NULL DEFAULT 0 CHECK (reserved_count >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (drop_id, bucket_number)
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    drop_id UUID NOT NULL,
    bucket_id UUID NOT NULL,
    status VARCHAR(50) NOT NULL,
    idempotency_key UUID,
    buyer_id TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS purchase_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    drop_id UUID NOT NULL,
    outcome VARCHAR(50) NOT NULL,
    failure_reason TEXT,
    occ_retries INTEGER NOT NULL DEFAULT 0,
    idempotency_key UUID,
    buyer_id TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS naive_simulation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    drop_id UUID NOT NULL,
    configured_inventory INTEGER NOT NULL CHECK (configured_inventory > 0),
    buyers INTEGER NOT NULL CHECK (buyers > 0),
    sold_count INTEGER NOT NULL DEFAULT 0 CHECK (sold_count >= 0),
    oversold_units INTEGER NOT NULL DEFAULT 0 CHECK (oversold_units >= 0),
    duration_ms INTEGER,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS naive_simulation_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL,
    buyer_index INTEGER NOT NULL CHECK (buyer_index >= 0),
    outcome VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS naive_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID NOT NULL,
    buyer_index INTEGER NOT NULL CHECK (buyer_index >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
] as const;

/** Idempotent migrations for databases initialized before newer columns existed. */
export const MIGRATION_STATEMENTS = [
  `ALTER TABLE purchase_attempts ADD COLUMN occ_retries INTEGER`,
  `ALTER TABLE orders ADD COLUMN idempotency_key UUID`,
  `ALTER TABLE orders ADD COLUMN buyer_id TEXT`,
  `ALTER TABLE purchase_attempts ADD COLUMN idempotency_key UUID`,
  `ALTER TABLE purchase_attempts ADD COLUMN buyer_id TEXT`,
  `ALTER TABLE drops ADD COLUMN purchase_limit_per_buyer INTEGER`,
] as const;

export const INDEX_STATEMENTS = [
  "CREATE INDEX ASYNC IF NOT EXISTS idx_reservation_buckets_drop_id ON reservation_buckets (drop_id)",
  "CREATE INDEX ASYNC IF NOT EXISTS idx_orders_drop_id ON orders (drop_id)",
  "CREATE INDEX ASYNC IF NOT EXISTS idx_orders_bucket_id ON orders (bucket_id)",
  "CREATE INDEX ASYNC IF NOT EXISTS idx_purchase_attempts_drop_id ON purchase_attempts (drop_id)",
  "CREATE INDEX ASYNC IF NOT EXISTS idx_orders_drop_buyer ON orders (drop_id, buyer_id)",
  "CREATE UNIQUE INDEX ASYNC IF NOT EXISTS idx_orders_drop_idempotency ON orders (drop_id, idempotency_key)",
  "CREATE INDEX ASYNC IF NOT EXISTS idx_naive_simulation_attempts_run_id ON naive_simulation_attempts (run_id)",
  "CREATE INDEX ASYNC IF NOT EXISTS idx_naive_simulation_runs_drop_id ON naive_simulation_runs (drop_id)",
  "CREATE INDEX ASYNC IF NOT EXISTS idx_naive_orders_run_id ON naive_orders (run_id)",
] as const;
