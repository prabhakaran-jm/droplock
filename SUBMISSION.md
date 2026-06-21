# H0 Hackathon — DropLock Submission

Fill every `<TODO>` before submitting on DevPost (https://h01.devpost.com/).

## Project

- **DevPost project name:** `<TODO: DropLock>`
- **Elevator pitch (≤ 200 chars):** `<TODO: A global scarcity engine that never oversells — Aurora DSQL enforces a provable inventory cap under flash-sale concurrency, deployed on Vercel.>`
- **Track:** Million-scale global app (Track 3)
- **AWS Database used:** Amazon **Aurora DSQL**

## Links

- **Vercel live URL:** `<TODO: https://<project>.vercel.app>`
- **Vercel Team ID:** `<TODO: team_xxxxxxxxxxxx>` (vercel.com → team → Settings → General → Team ID)
- **GitHub repo (public):** `<TODO: https://github.com/<owner>/droplock>`
- **Demo video (YouTube, < 3 min, public):** `<TODO: https://youtu.be/...>`

## Required artifacts

- **Architecture diagram:** [docs/architecture.png](docs/architecture.png) (source:
  [docs/architecture.mmd](docs/architecture.mmd); regenerate with
  `npx @mermaid-js/mermaid-cli -i docs/architecture.mmd -o docs/architecture.png -b white`)
- **AWS Aurora DSQL proof screenshot:** `<TODO: AWS Console → Aurora DSQL cluster, or Vercel env/storage config>`

## Reproduce

- **Build command:** `npm run build`
- **Schema + seed:** `npm run db:schema && npm run db:seed`
- **Dev server:** `npm run dev`
- **Concurrency proof:** `npx tsx scripts/test-limit-race.ts`

## Required environment variables

Set in Vercel → Settings → Environment Variables (never commit). Details in
[README.md](README.md#environment-variables).

| Variable | Required | Notes |
|----------|----------|-------|
| `AURORA_DSQL_HOST` | yes | DSQL cluster endpoint |
| `AWS_REGION` | yes | Cluster region |
| `AWS_ACCESS_KEY_ID` | yes* | Prefer Vercel OIDC IAM role instead |
| `AWS_SECRET_ACCESS_KEY` | yes* | Prefer Vercel OIDC IAM role instead |
| `AURORA_DSQL_USER` | no | default `admin` |
| `AURORA_DSQL_DATABASE` | no | default `postgres` |
| `AURORA_DSQL_PORT` | no | default `5432` |
| `AURORA_DSQL_POOL_MAX` | no | default `30` |

\* Use the Vercel Marketplace OIDC integration (no stored keys) where possible.

## Demo video outline (≤ 3 min)

1. **Problem (0:00–0:30)** — flash-sale oversell; who it hurts.
2. **Product (0:30–1:00)** — create a drop, Buy Now, idempotent + per-buyer cap.
3. **Proof (1:00–2:00)** — dashboard → run 500-buyer comparison → naive **FAILED** (oversold) vs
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
