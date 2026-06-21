# DropLock

**A global scarcity engine that never oversells — built on Aurora DSQL and Vercel.**

DropLock runs high-demand, limited-inventory "drops" (game item launches, ticket presales, sneaker
releases, creator merch, fan events) where thousands of concurrent buyers compete for a fixed global
cap. The hard requirement: **successful purchases must never exceed configured inventory**, no matter
how much concurrency hits the system. DropLock enforces that invariant inside Amazon Aurora DSQL and
proves it live with a side-by-side comparison against a naive inventory counter.

---

## The problem

Flash sales and scarcity drops are a distributed-systems trap. The naive pattern — read a sold count,
check it against the cap, then write a new order — oversells under concurrency because many requests
read the same stale count before any of them writes. The result is angry customers, refunds,
chargebacks, and reputational damage. Caching layers and read replicas make it worse: they widen the
stale-read window.

The correct fix is a strongly consistent source of truth that enforces the cap *at write time*, under
serializable isolation, while still absorbing burst concurrency.

### Target users

- **Gaming / entertainment platforms** running limited in-game item or skin launches.
- **Ticketing platforms** with presales that sell out in seconds.
- **Commerce / creator platforms** dropping limited merch or digital collectibles.
- **Any team** that needs a provable global inventory cap under flash-sale load.

---

## Track 3 — Million-scale global app

DropLock targets **Track 3: Million-scale global app**. The architecture is built to scale to large
global demand:

- **Stateless frontend + API on Vercel** scale horizontally with no in-memory inventory state.
- **Aurora DSQL** is the single, strongly consistent source of truth with independent
  storage/compute scaling and active-active multi-region capability.
- **Inventory sharding** spreads concurrent writes across rows so the global cap is not a single hot
  counter — add shards to raise write throughput.

---

## Why Aurora DSQL

Aurora DSQL provides **distributed PostgreSQL with serializable isolation** and optimistic
concurrency control. That is exactly the primitive a scarcity engine needs:

- **Serializable isolation** means concurrent transactions that read-then-write the same inventory
  cannot both win on stale data — conflicting transactions abort with `40001` and are retried.
- **Conditional updates** (`UPDATE ... WHERE reserved_count < capacity`) enforce the cap inside the
  database, not in application memory.
- **No connection-state correctness dependency** — stateless API routes can scale out freely while
  DSQL remains authoritative.
- **Independent storage/compute scaling** and multi-region design fit million-scale, global demand.

The standout insight: the *same* serializable-isolation mechanism that prevents global oversell also
enforces the per-buyer purchase limit with zero extra locking code.

## Why Vercel

- **Next.js App Router** server components + route handlers deploy as serverless functions that scale
  horizontally with demand.
- **Zero inventory state at the edge** — every reservation flows to DSQL, so adding instances never
  risks the invariant.
- **Fast iteration** — the same code that prototypes the drop runs the production deployment.

---

## Architecture overview

```
Browser ──► Vercel (Next.js)
              ├─ Server Components (drop page, dashboard)
              └─ Route Handlers (/api/drops/[dropId]/*)
                       │
                       ▼
              Aurora DSQL (PostgreSQL, serializable isolation)
              drops · reservation_buckets · orders · purchase_attempts
              naive_orders · naive_simulation_runs · naive_simulation_attempts
```

Full diagram and request flows: [docs/architecture.md](docs/architecture.md).

---

## Data model

| Table | Purpose |
|-------|---------|
| `drops` | One row per scarcity event: name, price, `total_inventory`, `purchase_limit_per_buyer`. |
| `reservation_buckets` | Inventory shards. Each row holds `capacity` + `reserved_count`; `UNIQUE (drop_id, bucket_number)`. The global cap = sum of shard capacities. |
| `orders` | Confirmed reservations. Carries `idempotency_key` and `buyer_id`; `UNIQUE (drop_id, idempotency_key)`. |
| `purchase_attempts` | Audit trail of every attempt: outcome, `failure_reason`, `occ_retries`, `idempotency_key`, `buyer_id`. |
| `naive_orders` / `naive_simulation_runs` / `naive_simulation_attempts` | Demo-only tables for the naive comparison. Never touched by the real purchase path. |

Inventory is split across `BUCKET_COUNT` (10) shards, capacities balanced as evenly as possible and
never exceeding the unit count (e.g. 95 → `[10,10,10,10,10,9,9,9,9,9]`, 5 → `[1,1,1,1,1]`).

---

## Reservation algorithm

Every purchase runs inside a DSQL transaction with an optimistic-concurrency retry loop
(`src/lib/reservation-engine.ts`):

1. **Idempotency check** — if an `Idempotency-Key` was supplied and an order already exists for it,
   return that order (replay, HTTP 200). Double-clicks and network retries never create duplicates.
2. **Per-buyer limit** — count the buyer's confirmed orders; if `>= purchase_limit_per_buyer`, reject
   (HTTP 429). Serializable isolation makes this race-safe with no extra locks.
3. **Pick a shard** — select a random non-full bucket (`reserved_count < capacity`). Randomization
   spreads contention across shards instead of stampeding one hot row.
4. **Conditional reserve** — `UPDATE reservation_buckets SET reserved_count = reserved_count + 1
   WHERE id = $1 AND reserved_count < capacity RETURNING id`. If it affects zero rows, the bucket
   filled mid-flight → treat as a conflict.
5. **Commit order + audit** — insert the `orders` row and a `purchase_attempts` row, commit.
6. **Retry on conflict** — DSQL serialization conflicts (`40001`/`40P01`) and capacity races are
   retried with exponential backoff up to `MAX_OCC_RETRIES`. A unique-violation on the idempotency
   key is resolved by returning the existing order.

The invariant — `successful purchases <= configured inventory` — holds because the cap is enforced by
the conditional `UPDATE` and DSQL's serializable isolation, never by application memory.

---

## Naive vs DropLock proof

The dashboard runs a live, head-to-head burst against Aurora DSQL (demo drop only):

- **Naive path** — concurrent `SELECT COUNT → INSERT` with no conditional capacity guard, modelling
  the common broken pattern. It oversells.
- **DropLock path** — the sharded, conditional-update reservation engine. It holds the cap exactly.

Representative live run (500 concurrent buyers, 100 inventory):

| Engine | Sold | Oversold | Duration |
|--------|------|----------|----------|
| Naive | 121 / 100 | **21** | ~8.6 s |
| DropLock on Aurora DSQL | 100 / 100 | **0** | ~18 s |

Even a careless app on DSQL is safer than most stacks (serializable isolation catches many conflicts),
but only DropLock's conditional-update design closes the gap to exactly **0** oversold.

Reproduce concurrency safety locally:

```bash
npx tsx scripts/test-limit-race.ts   # idempotency + per-buyer limit under concurrency
```

---

## Local setup

Prerequisites: Node 20+, an Aurora DSQL cluster, AWS credentials with DSQL access.

```bash
npm install
cp .env.local.example .env.local   # then fill in values (see below)
npm run db:schema                  # create tables + indexes on DSQL
npm run db:seed                    # seed the demo drop
npm run dev                        # http://localhost:3000
```

Build for production:

```bash
npm run build
npm run start
```

---

## Environment variables

Set these in `.env.local` (local) and in Vercel → Settings → Environment Variables (production).
**Never commit credentials.** `.env*` is gitignored.

| Variable | Required | Description |
|----------|----------|-------------|
| `AURORA_DSQL_HOST` | yes | DSQL cluster endpoint hostname. |
| `AWS_REGION` | yes | AWS region of the cluster (also used as `AURORA_DSQL_REGION`). |
| `AWS_ACCESS_KEY_ID` | yes* | AWS access key for DSQL auth. |
| `AWS_SECRET_ACCESS_KEY` | yes* | AWS secret key for DSQL auth. |
| `AURORA_DSQL_USER` | no | DB user (default `admin`). |
| `AURORA_DSQL_DATABASE` | no | Database name (default `postgres`). |
| `AURORA_DSQL_PORT` | no | DB port (default `5432`). |
| `AURORA_DSQL_POOL_MAX` | no | Max pool connections (default `30`). |

\* For production, prefer the Vercel Marketplace OIDC integration (IAM role, no stored keys) over
static access keys.

---

## Demo flow

1. **Home** (`/`) — scarcity-engine pitch, use cases, how it works.
2. **Live drop** (`/drop/[id]`) — Buy Now (idempotent, per-buyer capped), flash-sale simulation,
   reset.
3. **Integrity dashboard** (`/drop/[id]/dashboard`) — inventory ledger, contention metrics, bucket
   grid, the **Naive vs DropLock** live comparison, and the global-invariant pass/fail badge.

Suggested demo: open the dashboard → run the 500-buyer comparison → show naive **FAILED** (oversold)
vs DropLock **PASSED** (oversold 0) → highlight that the cap held under burst.

---

## Submission checklist

See [SUBMISSION.md](SUBMISSION.md) for the full H0 submission packet.

- [ ] Vercel live URL
- [ ] Vercel Team ID
- [ ] Public GitHub repo
- [ ] < 3-minute demo video
- [ ] Architecture diagram ([docs/architecture.md](docs/architecture.md))
- [ ] AWS Aurora DSQL proof screenshot
- [ ] AWS Database used: **Aurora DSQL**
- [ ] Track: **Million-scale global app**
