# DropLock

**A global scarcity engine that never oversells — built on Aurora DSQL and Vercel.**

[![Live demo](https://img.shields.io/badge/Live_demo-droplock--one.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://droplock-one.vercel.app)
[![Demo video](https://img.shields.io/badge/Demo_video-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/xohvRogu42Y)
[![H0 Hackathon](https://img.shields.io/badge/H0-Hackathon-6B46C1?style=for-the-badge)](https://h01.devpost.com/)
[![Track 3](https://img.shields.io/badge/Track-Million--scale_global_app-10B981?style=for-the-badge)](https://h01.devpost.com/)

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Amazon Aurora DSQL](https://img.shields.io/badge/Amazon-Aurora_DSQL-232F3E?style=flat-square&logo=amazon-aws&logoColor=white)](https://aws.amazon.com/rds/aurora/dsql/)
[![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)
[![Vercel OIDC](https://img.shields.io/badge/Auth-Vercel_OIDC-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/docs/oidc/aws)
[![Node.js](https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)

DropLock runs high-demand, limited-inventory **drops** — game item launches, ticket presales, sneaker
releases, creator merch, fan events — where thousands of concurrent buyers compete for a fixed global
cap. The hard requirement: **successful purchases must never exceed configured inventory**, no matter
how much concurrency hits the system. DropLock enforces that invariant inside Amazon Aurora DSQL and
proves it live with a side-by-side comparison against a naive inventory counter.

| | |
|---|---|
| **Live app** | [droplock-one.vercel.app](https://droplock-one.vercel.app) |
| **Demo video** | [https://youtu.be/Bu0fhHjV7yk](https://youtu.be/Bu0fhHjV7yk) |
| **Submission** | [SUBMISSION.md](SUBMISSION.md) · [DevPost](https://h01.devpost.com/) |
| **Proof** | Dashboard → **Run 500-buyer comparison** → Naive **FAILED** vs DropLock **PASSED** (0 oversold) |

<p align="center">
  <a href="https://droplock-one.vercel.app">
    <img src="docs/droplock-devpost-thumbnail.png" alt="Naive FAILED (oversold) vs DropLock PASSED (0 oversold) on Aurora DSQL" width="720">
  </a>
</p>

## Contents

- [The problem](#the-problem)
- [Track 3 — Million-scale global app](#track-3--million-scale-global-app)
- [Why Aurora DSQL](#why-aurora-dsql)
- [Why Vercel](#why-vercel)
- [Architecture overview](#architecture-overview)
- [Data model](#data-model)
- [Reservation algorithm](#reservation-algorithm)
- [Naive vs DropLock proof](#naive-vs-droplock-proof)
- [Local setup](#local-setup)
- [Production deployment (Vercel + OIDC)](#production-deployment-vercel--oidc)
- [Environment variables](#environment-variables)
- [Demo flow](#demo-flow)
- [Submission checklist](#submission-checklist)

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
- **Vercel OIDC → IAM role** authenticates to DSQL without long-lived access keys in production.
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

<p align="center">
  <img src="docs/architecture.png" alt="DropLock architecture: Vercel Next.js to Aurora DSQL" width="640">
</p>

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

Full diagram and request flows: [docs/architecture.md](docs/architecture.md) ·
[docs/dsql-proof-screenshot.png](docs/dsql-proof-screenshot.png)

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
| Naive (production DSQL) | ~105–108 / 100 | **5–8** | ~8–10 s |
| Naive (local dev) | ~121 / 100 | **~21** | ~8 s |
| DropLock on Aurora DSQL | 100 / 100 | **0** | ~4–18 s |

Production naive oversell is lower than local dev because DSQL serializable isolation catches some races
even without a conditional capacity guard — but only DropLock's conditional-update design closes the
gap to exactly **0** oversold.

Reproduce concurrency safety locally:

```bash
npx tsx scripts/test-limit-race.ts   # idempotency + per-buyer limit under concurrency
```

---

## Local setup

Prerequisites: Node 20+, an Aurora DSQL **dev** cluster, AWS credentials with DSQL access.

```bash
npm install
cp .env.local.example .env.local   # dev cluster — see Dev vs prod below
npm run db:schema                  # schema on dev cluster
npm run db:seed                    # seed demo drop on dev cluster
npm run dev                        # http://localhost:3000
```

Build for production:

```bash
npm run build
npm run start
```

### Dev vs prod clusters

DropLock can use **two separate DSQL clusters**:

| | **Local dev** | **Vercel production** |
|---|---------------|------------------------|
| **Cluster** | `droplock-dev` (your personal AWS account) | Marketplace cluster (Vercel-linked AWS account) |
| **Env file** | `.env.local` | Injected on Vercel (`PGHOST`, `AWS_ROLE_ARN`, …) |
| **Auth** | Static IAM keys | Vercel OIDC → `AWS_ROLE_ARN` |
| **Scripts** | `npm run db:schema` / `db:seed` | `npm run db:schema:prod` / `db:seed:prod` (one-time) |

**Local (`.env.local`)** — point at your dev cluster:

```env
AURORA_DSQL_HOST=izt3gtaxd755fnmcwh2evnrcim.dsql.us-east-1.on.aws
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=...   # IAM user in your personal AWS account
AWS_SECRET_ACCESS_KEY=...
```

**Do not set `AWS_ROLE_ARN` in `.env.local`** — OIDC only works on Vercel.

**Production (Vercel)** — keep Marketplace-injected vars only:

- `PGHOST`, `PGUSER`, `PGDATABASE`, `PGPORT`, `AWS_REGION`, `AWS_ROLE_ARN`
- **Remove** `AURORA_DSQL_HOST` if it points at the dev cluster
- **Remove** static `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`

**One-time prod seed from your machine** (OIDC does not work locally):

```bash
cp .env.production.local.example .env.production.local
# Fill with prod PGHOST + one-time IAM keys from the Vercel-linked AWS account
# (Sign in via Vercel Integration → AWS console → IAM → create access key)
npm run db:schema:prod
npm run db:seed:prod
```

Then push code, redeploy, and verify `curl https://droplock-one.vercel.app/api/health` → `"auth":"oidc"`.

---

## Production deployment (Vercel + OIDC)

DropLock uses **Vercel OIDC federation** in production — no long-lived `AWS_ACCESS_KEY_ID` /
`AWS_SECRET_ACCESS_KEY` stored in Vercel. When `AWS_ROLE_ARN` is set, the pool authenticates via
[`@vercel/oidc-aws-credentials-provider`](https://www.npmjs.com/package/@vercel/oidc-aws-credentials-provider)
and [`attachDatabasePool`](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package#attachdatabasepool)
for serverless-safe connection lifecycle.

### Option A — Vercel Marketplace (recommended)

1. In Vercel → **Integrations** → install [**Amazon Aurora DSQL**](https://vercel.com/marketplace/aws/aws-dsql).
2. Connect the integration to this project and your DSQL cluster.
3. Vercel injects `PGHOST`, `AWS_ROLE_ARN`, `AWS_REGION`, and related vars automatically.
4. **Remove** static `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` from Vercel env vars.
5. Redeploy.

### Option B — Manual OIDC setup

1. **Enable OIDC** on the Vercel team ([docs](https://vercel.com/docs/oidc)).
2. In **AWS IAM** → **Identity providers** → add OpenID Connect:
   - Provider URL: `https://oidc.vercel.com/[TEAM_SLUG]`
   - Audience: `https://vercel.com/[TEAM_SLUG]`
3. Create an IAM **role** with a trust policy allowing `sts:AssumeRoleWithWebIdentity` from that
   provider (scope `sub` to this project + environment).
4. Attach a permissions policy for DSQL connect, e.g.:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["dsql:DbConnect", "dsql:DbConnectAdmin"],
      "Resource": "*"
    }
  ]
}
```

5. Set in Vercel → **Environment Variables** (Production + Preview):

| Variable | Value |
|----------|--------|
| `AURORA_DSQL_HOST` | DSQL cluster endpoint |
| `AWS_REGION` | Cluster region (pin explicitly — do not rely on runtime region alone) |
| `AWS_ROLE_ARN` | IAM role ARN from step 3 |

6. Redeploy. The app picks up OIDC automatically when `AWS_ROLE_ARN` is present.

### Auth mode summary

| Environment | `AWS_ROLE_ARN` | Credentials |
|-------------|----------------|-------------|
| **Vercel production** | Set | OIDC → assume IAM role → DSQL IAM token |
| **Local dev** | Unset | `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` or AWS CLI profile |

Implementation: [`src/lib/aws-credentials.ts`](src/lib/aws-credentials.ts) · [`src/lib/db.ts`](src/lib/db.ts)

### Burst resilience under OIDC

Under OIDC, every DSQL connection needs short-lived credentials. A 500-buyer burst that opens many
connections at once would otherwise trigger a **token storm**: hundreds of concurrent
`sts:AssumeRoleWithWebIdentity` + DNS lookups saturate the libuv resolver threadpool and surface as
`Failed to generate DSQL token: getaddrinfo EBUSY sts.<region>.amazonaws.com`.

DropLock defends in layers (all active automatically when `AWS_ROLE_ARN` is set):

- **Single-flight credential cache** — concurrent connects collapse to **one** STS call, cached ~5
  min ([`aws-credentials.ts`](src/lib/aws-credentials.ts)).
- **Bounded burst concurrency** — bursts run in batches (default **15** under OIDC) instead of
  firing all buyers at once ([`burst-batch.ts`](src/lib/burst-batch.ts)).
- **Pool pre-warm** — `warmDbPool()` resolves credentials and warms connections before the burst
  ([`db.ts`](src/lib/db.ts)).
- **Transient-error retry** — STS/DNS errors (`EBUSY`, `getaddrinfo`, `ETIMEDOUT`, …) retry with
  exponential backoff.

Validated in production: 500-buyer compare on the live deployment completes with **0 oversold** and
no token errors (DropLock burst ≈ 4 s).

Tuning knobs (env, optional):

| Variable | Effect |
|----------|--------|
| `AURORA_DSQL_BURST_CONCURRENCY` | Override the per-batch concurrency (lower → gentler on STS/DNS; default 15 under OIDC, 500 locally). |
| `UV_THREADPOOL_SIZE` | Widen the libuv DNS threadpool (e.g. `64`). Set if `getaddrinfo EBUSY` persists. |

---

## Environment variables

Set in `.env.local` (local) and in Vercel → Settings → Environment Variables (production).
**Never commit credentials.** `.env*` is gitignored.

### Always required

| Variable | Description |
|----------|-------------|
| `AURORA_DSQL_HOST` | DSQL cluster endpoint (or use `PGHOST` from Marketplace integration). |
| `AWS_REGION` | AWS region of the cluster. **Pin this in Vercel** — do not rely on the runtime region alone. |

### Production (Vercel OIDC)

| Variable | Required | Description |
|----------|----------|-------------|
| `AWS_ROLE_ARN` | yes | IAM role ARN for Vercel OIDC federation. When set, static keys are not used. |

### Local development only

| Variable | Required | Description |
|----------|----------|-------------|
| `AWS_ACCESS_KEY_ID` | yes* | IAM user access key with DSQL connect permissions. |
| `AWS_SECRET_ACCESS_KEY` | yes* | Matching secret key. Omit both on Vercel when using OIDC. |

### Optional

| Variable | Default | Description |
|----------|---------|-------------|
| `AURORA_DSQL_USER` | `admin` | DB user (`PGUSER` also supported). |
| `AURORA_DSQL_DATABASE` | `postgres` | Database name (`PGDATABASE` also supported). |
| `AURORA_DSQL_PORT` | `5432` | DB port (`PGPORT` also supported). |
| `AURORA_DSQL_POOL_MAX` | `30` | Max pool connections. |
| `AURORA_DSQL_BURST_CONCURRENCY` | 15 (OIDC) / 500 | Per-batch concurrency for burst simulations. |
| `UV_THREADPOOL_SIZE` | `4` | libuv threadpool size. Raise (e.g. `64`) to avoid `getaddrinfo EBUSY` under burst. |
| `STRIPE_CHECKOUT_ENABLED` | off | Set `true` + `STRIPE_SECRET_KEY` (`sk_test_…`) for demo Stripe Checkout on seeded drop. |

\* Local only. Production should use **OIDC + `AWS_ROLE_ARN`**, not stored access keys.

---

## Demo flow

1. **Home** (`/`) — scarcity-engine pitch, use cases, how it works.
2. **Live drop** (`/drop/[id]`) — Buy Now (idempotent, per-buyer capped), optional **Stripe test
   checkout**, flash-sale simulation, reset.
3. **Integrity dashboard** (`/drop/[id]/dashboard`) — inventory ledger, contention metrics, bucket
   grid, animated **Naive vs DropLock** live comparison, and the global-invariant pass/fail badge.

Suggested demo: open the dashboard → run the 500-buyer comparison → watch naive count climb past the
cap (red) while DropLock holds at 100 (green) → show **FAILED** vs **PASSED** (oversold 0).

---

## Submission checklist

See [SUBMISSION.md](SUBMISSION.md) for the full H0 submission packet.

- [x] Vercel live URL — [droplock-one.vercel.app](https://droplock-one.vercel.app)
- [x] Vercel Team ID
- [x] Public GitHub repo
- [x] Demo video — [youtu.be/xohvRogu42Y](https://youtu.be/xohvRogu42Y)
- [x] Architecture diagram — [docs/architecture.png](docs/architecture.png)
- [x] AWS Aurora DSQL proof screenshot — [docs/dsql-proof-screenshot.png](docs/dsql-proof-screenshot.png)
- [ ] Bonus content (optional) — [docs/bonus-content.md](docs/bonus-content.md) (LinkedIn / social copy)
- [x] AWS Database used: **Aurora DSQL**
- [x] Track: **Million-scale global app**
