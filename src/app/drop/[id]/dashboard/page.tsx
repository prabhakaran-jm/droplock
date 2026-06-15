import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { Badge } from "@/components/ui/badge";
import { BucketUtilization } from "@/components/ui/bucket-utilization";
import { Button } from "@/components/ui/button";
import { MetricTile } from "@/components/ui/metric-tile";
import { Card } from "@/components/ui/card";
import { getDrop, isInvariantPassed } from "@/lib/store";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const drop = getDrop(id);

  if (!drop) notFound();

  const { metrics } = drop;
  const invariantPassed = isInvariantPassed(metrics);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl flex-1 px-6 py-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-zinc-500">
              Integrity Dashboard
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
              {drop.name}
            </h1>
            <p className="mt-1 font-mono text-xs text-zinc-400">{drop.id}</p>
          </div>
          <Badge variant={invariantPassed ? "success" : "error"}>
            Global Inventory Invariant: {invariantPassed ? "PASSED" : "FAILED"}
          </Badge>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricTile
            label="Configured Inventory"
            value={metrics.configuredInventory}
            hint="Global cap across all regions"
          />
          <MetricTile
            label="Successful Purchases"
            value={metrics.successfulPurchases}
            accent="success"
            hint="Confirmed reservations"
          />
          <MetricTile
            label="Failed Attempts"
            value={metrics.failedAttempts}
            accent="warning"
            hint="Rejected at capacity"
          />
          <MetricTile
            label="Oversold Units"
            value={metrics.oversoldUnits}
            accent={metrics.oversoldUnits === 0 ? "success" : "error"}
            hint="Must remain 0"
          />
        </div>

        <div className="mt-6">
          <BucketUtilization
            used={metrics.reservationBucketUsed}
            size={metrics.reservationBucketSize}
          />
        </div>

        <Card className="mt-6">
          <h2 className="font-semibold text-zinc-900">Invariant Check</h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            DropLock verifies that{" "}
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs">
              successful_purchases ≤ configured_inventory
            </code>{" "}
            holds globally. Aurora DSQL reservation buckets prevent race
            conditions during concurrent flash-sale traffic.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${invariantPassed ? "bg-emerald-500" : "bg-red-500"}`}
            />
            <span className="text-sm font-medium text-zinc-700">
              {invariantPassed
                ? "No overselling detected — inventory integrity maintained"
                : "Overselling detected — invariant violated"}
            </span>
          </div>
        </Card>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button href={`/drop/${drop.id}`}>View Live Drop</Button>
          <Button href={`/drop/${drop.id}`} variant="secondary">
            Simulate Buyers
          </Button>
          <Button href="/create" variant="ghost">
            Create Drop
          </Button>
          <Link
            href="/"
            className="inline-flex items-center px-4 py-2.5 text-sm font-medium text-zinc-600 hover:text-zinc-900"
          >
            ← Back to home
          </Link>
        </div>
      </main>
    </>
  );
}
