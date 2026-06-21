import Link from "next/link";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DEMO_DROP_ID } from "@/lib/constants";

const USE_CASES = [
  "Sneaker drops",
  "Concert tickets",
  "Game-item launches",
  "NFT mints",
  "Creator merchandise",
  "Fan events",
] as const;

const HERO_STATS = [
  { label: "Oversold units", value: "0", accent: "text-primary" },
  { label: "Global inventory cap", value: "1", accent: "text-foreground" },
  { label: "Source of truth", value: "DSQL", accent: "text-accent" },
] as const;

const HIGHLIGHTS = [
  {
    title: "Zero overselling",
    body: "Successful purchases never exceed configured inventory. The invariant is audited and provable after every burst.",
  },
  {
    title: "Global inventory cap",
    body: "Any number of buyers compete worldwide for one limited cap. Aurora DSQL stays the strongly consistent source of truth.",
  },
  {
    title: "Distributed transactions",
    body: "Reservations commit through Aurora DSQL transactions — no in-memory counters, no regional drift, no double-spend.",
  },
  {
    title: "Conflict retries resolved",
    body: "Concurrent writes that collide are retried and reconciled automatically without ever breaking the cap.",
  },
  {
    title: "Inventory shard architecture",
    body: "The global cap is split across shard rows so million-scale demand spreads instead of fighting one hot row.",
  },
  {
    title: "Stateless edge scale",
    body: "Vercel API routes hold no inventory state and scale horizontally while DSQL enforces the worldwide limit.",
  },
] as const;

const ARCH_FLOW = [
  "Buyer Request",
  "Regional API Route",
  "Aurora DSQL Transaction",
  "Inventory Shard",
  "Order Commit",
  "Invariant Audit",
] as const;

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-70" />
          <div className="pointer-events-none absolute inset-0 bg-glow" />
          <div className="relative mx-auto max-w-6xl px-6 py-24">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="live">Powered by Aurora DSQL</Badge>
                <Badge variant="neutral">Global scarcity engine</Badge>
              </div>
              <h1 className="mt-6 text-balance text-5xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl">
                Run high-demand global drops without overselling.
              </h1>
              <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground">
                DropLock is a global scarcity engine for million-scale launches —
                sneaker drops, concert tickets, game-item launches, NFT mints, and
                creator merch. Any number of buyers can compete worldwide for a
                limited inventory cap, and Aurora DSQL remains the strongly
                consistent source of truth that enforces it.
              </p>
              <div className="mt-10 flex flex-wrap gap-3">
                <Button href="/create">Configure a Drop</Button>
                <Button href={`/drop/${DEMO_DROP_ID}`} variant="secondary">
                  View Live Drop
                </Button>
                <Button
                  href={`/drop/${DEMO_DROP_ID}/dashboard`}
                  variant="ghost"
                >
                  Integrity Dashboard
                </Button>
              </div>

              <dl className="mt-14 grid max-w-xl grid-cols-3 gap-4">
                {HERO_STATS.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-border bg-card/60 p-4 backdrop-blur-sm"
                  >
                    <dd
                      className={`font-mono text-3xl font-semibold tabular-nums ${stat.accent}`}
                    >
                      {stat.value}
                    </dd>
                    <dt className="mt-1 text-xs text-muted-foreground">
                      {stat.label}
                    </dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Use-case ticker */}
          <div className="relative border-t border-border bg-muted/40 py-4">
            <div className="flex overflow-hidden">
              <div className="flex shrink-0 animate-ticker items-center gap-8 pr-8">
                {[...USE_CASES, ...USE_CASES].map((label, i) => (
                  <span
                    key={`${label}-${i}`}
                    className="flex items-center gap-2 whitespace-nowrap text-sm text-muted-foreground"
                  >
                    <span className="h-1 w-1 rounded-full bg-primary" />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            How it works
          </h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {[
              {
                step: "01",
                title: "Set the global cap",
                body: "Configure inventory for a worldwide scarcity event. Aurora DSQL enforces one cap across every region.",
              },
              {
                step: "02",
                title: "Open the drop",
                body: "Millions of buyers hit stateless Vercel API routes. Inventory shards absorb concurrent reservation pressure.",
              },
              {
                step: "03",
                title: "Prove integrity",
                body: "The audit dashboard proves successful purchases never exceed configured inventory — even after a burst.",
              },
            ].map((item) => (
              <Card key={item.step}>
                <span className="font-mono text-xs text-primary">
                  {item.step}
                </span>
                <h3 className="mt-3 font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Highlights */}
        <section className="border-t border-border bg-muted/30">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <h2 className="text-balance text-3xl font-semibold tracking-tight text-foreground">
              Built for million-scale demand
            </h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Every guarantee below is enforced in the database — not in app
              memory — so the global cap holds under worldwide flash-sale load.
            </p>
            <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {HIGHLIGHTS.map((item) => (
                <div key={item.title} className="bg-card p-6">
                  <h3 className="font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">Architecture</Badge>
          </div>
          <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight text-foreground">
            Stateless edge, strongly consistent core
          </h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Stateless Vercel API routes accept reservation requests at scale.
            Aurora DSQL shards the global cap and commits orders with distributed
            transactional integrity — no single hot inventory row.
          </p>

          <div className="mt-10 overflow-hidden rounded-xl border border-border bg-card p-6">
            <div className="flex flex-wrap items-center gap-2">
              {ARCH_FLOW.map((step, i) => (
                <div key={step} className="flex items-center gap-2">
                  <span className="rounded-lg border border-border-strong bg-elevated px-3 py-2 text-xs font-medium text-foreground">
                    {step}
                  </span>
                  {i < ARCH_FLOW.length - 1 && (
                    <span className="text-primary/60" aria-hidden>
                      →
                    </span>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-6 grid gap-4 border-t border-border pt-6 sm:grid-cols-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-primary">
                  Inventory shards
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Concurrent writes spread across shard rows instead of one hot
                  counter.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-primary">
                  Conflict retries resolved
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Colliding writes retry and reconcile without breaking the cap.
                </p>
              </div>
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-primary">
                  Provable cap
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The audit trail proves sold ≤ configured inventory after every
                  burst.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <Card className="relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0 bg-glow opacity-70" />
            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-semibold text-foreground">
                  See it under flash-sale pressure
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Run the pre-seeded demo drop or configure your own scarcity
                  event in seconds.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <Button href="/create">Configure a Drop</Button>
                <Link
                  href={`/drop/${DEMO_DROP_ID}/dashboard`}
                  className="text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                >
                  Open integrity dashboard →
                </Link>
              </div>
            </div>
          </Card>
        </section>
      </main>
    </>
  );
}
