# DropLock Architecture

DropLock is a Next.js application deployed on Vercel, backed by a single Amazon Aurora DSQL cluster.
The frontend and API hold no inventory state; Aurora DSQL is the strongly consistent source of truth
that enforces the global inventory cap under concurrency.

## System diagram

```mermaid
flowchart TB
    subgraph Client
        B["Browser / PWA<br/>(buyers worldwide)"]
        ST["Stripe Checkout<br/>(test mode, demo only)"]
    end

    subgraph Vercel["Vercel — Next.js 16 (App Router)"]
        OIDC["Vercel OIDC → AWS IAM<br/>(production auth)"]
        SC["Server Components<br/>drop page · dashboard"]
        RH["Route Handlers<br/>purchase · compare · checkout · stats · reset · health"]
        SA["Server Action<br/>createDropAction"]
    end

    subgraph AWS["AWS"]
        subgraph DSQL["Amazon Aurora DSQL — serializable isolation"]
            T1["drops"]
            T2["reservation_buckets<br/>(inventory shards)"]
            T3["orders"]
            T4["purchase_attempts<br/>(audit trail)"]
            T5["naive_simulation_*<br/>(honest compare demo)"]
        end
    end

    B -->|HTTP| SC
    B -->|fetch JSON| RH
    B -->|form submit| SA
    B -->|redirect| ST
    ST -->|success URL| B
    RH --> OIDC
    OIDC -->|IAM token| DSQL
    SC -->|SQL read| DSQL
    RH -->|SQL transactions + OCC retry| DSQL
    SA -->|createWithBuckets tx| DSQL
```

> Export: `npx @mermaid-js/mermaid-cli -i docs/architecture.mmd -o docs/architecture.png -b white`
> (source: [architecture.mmd](architecture.mmd), output: [architecture.png](architecture.png) for DevPost upload).

## Components

| Component | Type | Responsibility |
|-----------|------|----------------|
| Browser / PWA | Client | Buyer and operator UI. Sends `Idempotency-Key` + `X-Buyer-Id` headers on purchase. |
| Server Components | Next.js RSC | Render drop page and integrity dashboard. Read drop/stats via repositories at request time. |
| Route Handlers | Next.js API (serverless) | Stateless purchase, simulation, compare, stats, reset, Stripe checkout (demo), health. |
| `createDropAction` | Next.js Server Action | Creates a drop + its inventory shards in one DSQL transaction. |
| `reservation-engine` | Library | Core OCC reservation algorithm, stats, burst simulation, reset. |
| `repositories` | Library | Typed SQL access for `drops`, `reservation_buckets`, `orders`. |
| `db` | Library | `AuroraDSQLPool`, batched deletes for demo reset, OIDC credential path, schema init. |
| Aurora DSQL | AWS database | Strongly consistent source of truth. Enforces the cap via conditional updates + serializable isolation. |

## Request flows

### Create drop
1. `/create` form submits to the `createDropAction` Server Action.
2. Action validates input, then calls `dropRepository.createWithBuckets()`.
3. In a **single transaction**: insert the `drops` row, then insert `BUCKET_COUNT` (10)
   `reservation_buckets` rows with balanced capacities summing exactly to the inventory.
4. Returns the new drop UUID; the client routes to `/drop/{uuid}`.

### Purchase
1. Browser `POST /api/drops/[dropId]/purchase` with `Idempotency-Key` (UUID) and `X-Buyer-Id`.
2. `attemptReservation` runs a DSQL transaction:
   - Idempotency replay check → if order exists for the key, return it (HTTP 200).
   - Per-buyer limit check → reject with HTTP 429 if `>= purchase_limit_per_buyer`.
   - Select a **random** non-full shard.
   - Conditional `UPDATE ... WHERE reserved_count < capacity RETURNING id`.
   - Insert `orders` + `purchase_attempts`, commit.
3. On `40001`/`40P01`/capacity race → retry with exponential backoff up to `MAX_OCC_RETRIES`.
   On idempotency unique-violation (`23505`) → return the existing order.
4. Responses: `201` confirmed, `200` idempotent replay, `409` sold out, `429` limit reached,
   `404` drop not found, `503` other failure.

### Simulation (flash-sale burst)
1. `POST /api/drops/[dropId]/simulate` with `{ buyers }` (1–5000).
2. `simulateBurst` fires `buyers` concurrent `attemptReservation` calls (each a distinct simulated
   buyer) via `Promise.allSettled`.
3. Aggregates succeeded / sold-out / limit-reached / conflict-exhausted / errors and returns updated
   stats. Demonstrates the cap holding under concurrency.

### Compare (naive vs DropLock)
1. `POST /api/drops/[dropId]/compare` with `{ buyers }`. **Demo drop only** — other drops throw
   `CompareNotAllowedError` (the naive run + reset would mutate inventory).
2. `runNaiveSimulation` fires concurrent unsafe `SELECT COUNT → INSERT` (no capacity guard) against
   `naive_orders` → oversells.
3. `resetDemoDrop` clears the demo drop, then `simulateBurst` runs the safe engine → holds the cap.
4. Returns both results for the side-by-side dashboard cards (animated count race, naive FAILED vs
   DropLock PASSED).

### Stripe checkout (demo drop only)
1. `POST /api/drops/[dropId]/checkout` creates a Stripe **test-mode** hosted checkout session.
2. User pays on Stripe (`4242…` test card); inventory is **not** decremented by Stripe.
3. Return URL → `POST /checkout/fulfill` verifies `payment_status=paid`, then calls the same
   `attemptReservation` path as Buy Now. No webhooks.

### Demo reset
1. `POST /api/drops/[dropId]/reset` clears orders and audit rows in **batched deletes** (Aurora DSQL
   transaction row limit), resets shard counts, and clears naive simulation tables.

### Dashboard stats
1. `/drop/[id]/dashboard` Server Component calls `getDropStats`, `getDropBuckets`,
   `getRejectedAtCapacityCount` in parallel.
2. `getDropStats` aggregates `orders` and `purchase_attempts`: confirmed purchases, failed attempts,
   summed OCC retries, remaining and oversold units.
3. Renders inventory ledger, contention metrics, bucket grid, comparison section, and the
   global-invariant PASSED/FAILED badge (`oversold === 0`).
4. The live `/api/drops/[dropId]/stats` endpoint refreshes metrics client-side after each action.

## AWS Database usage — Aurora DSQL

- **Engine:** Amazon Aurora DSQL (distributed PostgreSQL, serializable isolation, optimistic
  concurrency control).
- **Connectivity:** `@aws/aurora-dsql-node-postgres-connector` `AuroraDSQLPool` with IAM-based auth
  (`@aws-sdk/dsql-signer`). Production uses **Vercel OIDC** (`AWS_ROLE_ARN`); local dev uses static
  IAM keys against a separate cluster.
- **DDL:** each statement runs in its own transaction (DSQL requirement). Indexes use
  `CREATE INDEX ASYNC`. Schema changes ship as idempotent migrations (duplicate-column tolerant).
- **Correctness primitive:** the cap is enforced by `UPDATE reservation_buckets SET reserved_count =
  reserved_count + 1 WHERE id = $1 AND reserved_count < capacity RETURNING id` inside a serializable
  transaction. Conflicts abort and are retried; the invariant cannot be violated by stale reads.

## Scalability notes

- **Stateless compute:** Vercel server components and route handlers hold no inventory state, so they
  scale horizontally without coordination.
- **Inventory sharding:** the global cap is split across `reservation_buckets` rows. Random shard
  selection spreads write contention; more shards → more concurrent write throughput.
- **Independent DB scaling:** Aurora DSQL scales storage and compute independently and supports
  multi-region active-active for global, low-latency reads/writes.
- **Connection pooling:** a single pooled `AuroraDSQLPool` per instance avoids per-request connection
  handshakes.
- **Headroom:** throughput scales with shard count and DSQL capacity rather than a single hot
  counter — the bottleneck is configurable, not architectural.

## Security notes

- **Secrets:** AWS credentials live only in environment variables; `.env*` is gitignored and never
  committed. Production should use the **Vercel Marketplace OIDC integration** (IAM role, no stored
  keys).
- **Least privilege:** the DSQL principal should be scoped to only the required database and actions.
- **SQL injection:** all queries are parameterized (`$1, $2, ...`); no string interpolation of user
  input.
- **Input validation:** buyer counts are integer-bounded (1–5000); idempotency keys are UUID-format
  validated; create inputs are checked before any write.
- **Blast-radius control:** the destructive compare/reset path is restricted to the seeded demo drop
  via `CompareNotAllowedError`, enforced in both the library and the UI.
- **Identity caveat:** the demo uses a client-generated `buyer_id` (device token) in place of real
  authentication. Production would bind the per-buyer limit to an authenticated user identity.
