import Link from "next/link";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DEMO_DROP_ID } from "@/lib/constants";

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="live">Built on Aurora DSQL</Badge>
              <Badge variant="neutral">
                Transactionally consistent under distributed load
              </Badge>
            </div>
            <h1 className="mt-6 text-5xl font-semibold tracking-tight text-zinc-900">
              Global drops.
              <br />
              Zero overselling.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-zinc-600">
              DropLock lets creators run limited global product drops without
              overselling. Powered by Aurora DSQL, inventory stays consistent
              across regions — even during flash-sale demand spikes.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button href="/create">Create Drop</Button>
              <Button href={`/drop/${DEMO_DROP_ID}`} variant="secondary">
                View Live Drop
              </Button>
              <Button href={`/drop/${DEMO_DROP_ID}/dashboard`} variant="ghost">
                View Integrity Dashboard
              </Button>
            </div>
          </div>
        </section>

        <section className="border-t border-zinc-200 bg-zinc-50">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
              How it works
            </h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Configure inventory",
                  body: "Set a single global cap. Aurora DSQL enforces it across all regions.",
                },
                {
                  step: "02",
                  title: "Run the drop",
                  body: "Buyers hit your drop page. Inventory shards absorb flash-sale concurrency.",
                },
                {
                  step: "03",
                  title: "Verify integrity",
                  body: "The dashboard proves zero overselling with a real-time global invariant check.",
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
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-16">
          <Card className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-semibold text-zinc-900">
                Ready to demo?
              </h2>
              <p className="mt-1 text-sm text-zinc-600">
                Try the pre-seeded drop or create your own in seconds.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button href="/create">Create Drop</Button>
              <Link
                href={`/drop/${DEMO_DROP_ID}`}
                className="text-sm font-medium text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline"
              >
                View demo drop →
              </Link>
            </div>
          </Card>
        </section>
      </main>
    </>
  );
}
