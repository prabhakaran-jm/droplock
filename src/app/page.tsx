import Link from "next/link";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DEMO_DROP_ID } from "@/lib/constants";

const USE_CASES = [
  "Game item launches",
  "Concert ticket drops",
  "Sneaker releases",
  "Creator merch",
  "Digital collectibles",
  "Social fan events",
] as const;

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="live">Built on Aurora DSQL</Badge>
              <Badge variant="neutral">Global scarcity engine</Badge>
            </div>
            <h1 className="mt-6 text-5xl font-semibold tracking-tight text-zinc-900">
              Run high-demand global drops
              <br />
              without overselling.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-zinc-600">
              DropLock is a global scarcity engine for million-scale launches.
              Gaming drops, ticket presales, sneaker releases, creator merch, and
              fan events all share one problem: concurrent demand must never
              exceed a configured cap. Aurora DSQL is the strongly consistent
              source of truth that enforces it.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button href="/create">Configure a Drop</Button>
              <Button href={`/drop/${DEMO_DROP_ID}`} variant="secondary">
                View Live Drop
              </Button>
              <Button href={`/drop/${DEMO_DROP_ID}/dashboard`} variant="ghost">
                Integrity Dashboard
              </Button>
            </div>
          </div>
        </section>

        <section className="border-t border-zinc-200 bg-zinc-50">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
              Built for scarcity events
            </h2>
            <div className="mt-6 flex flex-wrap gap-2">
              {USE_CASES.map((label) => (
                <span
                  key={label}
                  className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-sm text-zinc-700"
                >
                  {label}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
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
                body: "Millions of buyers can hit stateless Vercel API routes. Inventory shards absorb concurrent reservation pressure.",
              },
              {
                step: "03",
                title: "Prove integrity",
                body: "The audit dashboard shows successful purchases never exceed configured inventory — even after a burst.",
              },
            ].map((item) => (
              <Card key={item.step}>
                <span className="font-mono text-xs text-zinc-400">
                  {item.step}
                </span>
                <h3 className="mt-2 font-semibold text-zinc-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  {item.body}
                </p>
              </Card>
            ))}
          </div>
        </section>

        <section className="border-t border-zinc-200 bg-zinc-50">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
              Built for million-scale demand
            </h2>
            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <Card>
                <h3 className="font-semibold text-zinc-900">
                  Stateless edge, consistent core
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Vercel frontend and API routes scale horizontally with no
                  in-memory inventory state. Every reservation flows through
                  Aurora DSQL — the single source of truth for the global cap.
                </p>
              </Card>
              <Card>
                <h3 className="font-semibold text-zinc-900">
                  Sharded writes, provable cap
                </h3>
                <ul className="mt-2 space-y-2 text-sm leading-relaxed text-zinc-600">
                  <li>
                    Inventory shards spread concurrent writes across rows to
                    reduce hot-row contention.
                  </li>
                  <li>
                    A conflict retry mechanism handles concurrent writes without
                    breaking the invariant.
                  </li>
                  <li>
                    The integrity dashboard proves successful purchases never
                    exceed configured inventory after every burst.
                  </li>
                </ul>
              </Card>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-16">
          <Card className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold text-zinc-900">
                See it under flash-sale pressure
              </h2>
              <p className="mt-1 text-sm text-zinc-600">
                Run the pre-seeded demo drop or configure your own scarcity
                event in seconds.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button href="/create">Configure a Drop</Button>
              <Link
                href={`/drop/${DEMO_DROP_ID}/dashboard`}
                className="text-sm font-medium text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline"
              >
                Open integrity dashboard →
              </Link>
            </div>
          </Card>
        </section>
      </main>
    </>
  );
}
