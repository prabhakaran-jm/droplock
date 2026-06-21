import Link from "next/link";
import { notFound } from "next/navigation";
import { CompareDemoSection } from "@/components/compare-demo-section";
import { DashboardResetSection } from "@/components/dashboard-reset-section";
import { Header } from "@/components/header";
import { ArchitecturePanel } from "@/components/ui/architecture-panel";
import { Badge } from "@/components/ui/badge";
import { BucketGrid } from "@/components/ui/bucket-grid";
import { Button } from "@/components/ui/button";
import { HowThisScalesPanel } from "@/components/ui/how-this-scales-panel";
import { InvariantProofPanel } from "@/components/ui/invariant-proof-panel";
import { KeyInsightCard } from "@/components/ui/key-insight-card";
import { MetricTile } from "@/components/ui/metric-tile";
import { SystemExplanationPanel } from "@/components/ui/system-explanation-panel";
import {
  getDropBuckets,
  getDropStats,
  getRejectedAtCapacityCount,
} from "@/lib/reservation-engine";
import { DEMO_DROP_ID } from "@/lib/constants";
import { dropRepository } from "@/lib/repositories";
import type { DropMetrics } from "@/lib/types";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const drop = await dropRepository.findById(id);

  if (!drop) notFound();

  const [stats, buckets, rejectedAtCapacity] = await Promise.all([
    getDropStats(id),
    getDropBuckets(id),
    getRejectedAtCapacityCount(id),
  ]);

  if (!stats) notFound();

  const metrics: DropMetrics = {
    configuredInventory: stats.configuredInventory,
    successfulPurchases: stats.successfulPurchases,
    failedAttempts: stats.failedAttempts,
    oversoldUnits: stats.oversoldUnits,
    buckets,
    contention: {
      conflictRetries: stats.conflictRetries,
      reservationConflictsResolved: stats.successfulPurchases,
      rejectedAtCapacity,
    },
  };

  const invariantPassed = stats.oversoldUnits === 0;
  const { contention } = metrics;

  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" />
          <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-12">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="live">Aurora DSQL</Badge>
                <Badge variant="neutral">
                  Transactionally consistent under distributed load
                </Badge>
              </div>
              <p className="mt-4 text-sm font-medium uppercase tracking-wider text-muted-foreground">
                Global scarcity audit
              </p>
              <h1 className="mt-1 text-balance text-3xl font-semibold tracking-tight text-foreground">
                {drop.name}
              </h1>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                {drop.id}
              </p>
            </div>
            <div
              className={`rounded-xl border px-4 py-3 ${
                invariantPassed
                  ? "border-success/30 bg-success-muted"
                  : "border-destructive/30 bg-destructive-muted"
              }`}
            >
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                Global Inventory Invariant
              </p>
              <p
                className={`mt-1 font-mono text-2xl font-semibold ${
                  invariantPassed ? "text-success" : "text-destructive"
                }`}
              >
                {invariantPassed ? "PASSED" : "FAILED"}
              </p>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-6 py-10">

        <section className="mt-8">
          <KeyInsightCard />
        </section>

        <div className="mt-8">
          <SystemExplanationPanel />
        </div>

        <section className="mt-8">
          <HowThisScalesPanel />
        </section>

        <section className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Inventory ledger
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricTile
              label="Configured cap"
              value={metrics.configuredInventory}
              hint="Global inventory limit for this scarcity event"
            />
            <MetricTile
              label="Reservations confirmed"
              value={metrics.successfulPurchases}
              hint="Committed orders in Aurora DSQL"
            />
            <MetricTile
              label="Failed Attempts"
              value={metrics.failedAttempts}
              hint="Total rejected requests"
            />
            <MetricTile
              label="Oversold Units"
              value={metrics.oversoldUnits}
              hint="Must remain 0"
            />
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Contention Under Load
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <MetricTile
              label="Conflict Retries"
              value={contention.conflictRetries.toLocaleString()}
              hint="Handled by the conflict retry mechanism during bursts"
            />
            <MetricTile
              label="Reservation Conflicts Resolved"
              value={contention.reservationConflictsResolved.toLocaleString()}
              hint="Conflicts reconciled without overselling"
            />
            <MetricTile
              label="Rejected At Capacity"
              value={contention.rejectedAtCapacity.toLocaleString()}
              hint="Requests denied when inventory shards are full"
            />
          </div>
        </section>

        <section className="mt-8">
          <BucketGrid buckets={metrics.buckets} />
        </section>

        <CompareDemoSection
          dropId={drop.id}
          configuredInventory={stats.configuredInventory}
          isDemoDrop={drop.id === DEMO_DROP_ID}
        />

        <section className="mt-8 grid gap-6 lg:grid-cols-2">
          <InvariantProofPanel metrics={metrics} passed={invariantPassed} />
          <ArchitecturePanel />
        </section>

        <DashboardResetSection dropId={drop.id} />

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
            className="inline-flex items-center px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            ← Back to home
          </Link>
          </div>
        </div>
      </main>
    </>
  );
}
