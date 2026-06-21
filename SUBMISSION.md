# H0 Hackathon — DropLock Submission

## Project

- **DevPost project name:** `DropLock: Global No-Oversell Drop Engine`
- **Elevator pitch (≤ 200 chars):** `Global scarcity engine for game drops, ticket presales & fan events — Aurora DSQL enforces one worldwide inventory cap under flash-sale concurrency. Vercel + OIDC in prod.`
- **Track:** Million-scale global app (Track 3) — infrastructure for **global entertainment scarcity** (game items, tickets, fan events); demo skin is a limited merch drop.
- **AWS Database used:** Amazon **Aurora DSQL**

## Links

- **Vercel live URL:** `https://droplock-one.vercel.app`
- **Vercel Team ID:** `team_t826XE30fABStPKp6KKDjPor` 
- **GitHub repo (public):** `https://github.com/prabhakaran-jm/droplock`
- **Demo video (YouTube, < 3 min, public):** `https://youtu.be/xohvRogu42Y`

## Required artifacts

- **Architecture diagram:** [docs/architecture.png](docs/architecture.png) (source:
  [docs/architecture.mmd](docs/architecture.mmd); regenerate with
  `npx @mermaid-js/mermaid-cli -i docs/architecture.mmd -o docs/architecture.png -b white`)
- **AWS Aurora DSQL proof screenshot:** [docs/dsql-proof-screenshot.png](docs/dsql-proof-screenshot.png)

## Reproduce

- **Build command:** `npm run build`
- **Schema + seed:** `npm run db:schema && npm run db:seed`
- **Dev server:** `npm run dev`
- **Concurrency proof:** `npx tsx scripts/test-limit-race.ts`

## Required environment variables

Set in Vercel → Settings → Environment Variables (never commit). Details in
[README.md](README.md#production-deployment-vercel--oidc).

| Variable | Required | Notes |
|----------|----------|-------|
| `AURORA_DSQL_HOST` | yes | DSQL cluster endpoint (or `PGHOST` from Marketplace) |
| `AWS_REGION` | yes | Cluster region — pin explicitly in Vercel |
| `AWS_ROLE_ARN` | yes (prod) | Vercel OIDC IAM role — **no static keys in production** |
| `AWS_ACCESS_KEY_ID` | local only | Local dev; remove from Vercel when OIDC is configured |
| `AWS_SECRET_ACCESS_KEY` | local only | Local dev; remove from Vercel when OIDC is configured |
| `AURORA_DSQL_USER` | no | default `admin` |
| `AURORA_DSQL_DATABASE` | no | default `postgres` |
| `AURORA_DSQL_PORT` | no | default `5432` |
| `AURORA_DSQL_POOL_MAX` | no | default `30` |
| `STRIPE_CHECKOUT_ENABLED` | no | `true` to show demo Stripe Checkout on seeded drop |
| `STRIPE_SECRET_KEY` | no | Stripe **test** secret key (`sk_test_…`); no webhooks |

Production auth: [`src/lib/aws-credentials.ts`](src/lib/aws-credentials.ts) uses
`@vercel/oidc-aws-credentials-provider` when `AWS_ROLE_ARN` is set.

## Demo video outline (≤ 3 min)

1. **Problem (0:00–0:30)** — flash-sale oversell at global scale (gaming, ticketing, fan events).
2. **Product (0:30–1:00)** — live drop, Buy Now, optional Stripe test checkout, idempotent + per-buyer cap.
3. **Proof (1:00–2:00)** — dashboard → animated 500-buyer comparison → naive **FAILED** (oversold) vs
   DropLock **PASSED** (oversold 0).
4. **Stack (2:00–2:40)** — Aurora DSQL serializable isolation + conditional update + sharding; stateless
   Vercel deploy; show the DSQL console.
5. **Close (2:40–3:00)** — Track 3 scale story.

## Judging-criteria mapping

- **Technological Implementation:** OCC reservation engine, idempotency, per-buyer limit, sharding,
  audit trail — all verifiable in `src/lib/reservation-engine.ts`.
- **Design:** purpose-built integrity dashboard; naive-vs-DropLock contrast.
- **Impact:** provable global cap for real scarcity events (gaming, ticketing, commerce).
- **Originality:** the same serializable-isolation mechanism enforces both the global cap and the
  per-buyer limit with no extra locking.
