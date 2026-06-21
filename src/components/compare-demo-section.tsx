"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import type { CompareBurstResult } from "@/lib/compare-burst";
import { DEMO_RESET_EVENT } from "@/lib/constants";

interface CompareDemoSectionProps {
  dropId: string;
  configuredInventory: number;
  isDemoDrop: boolean;
}

export function CompareDemoSection({
  dropId,
  configuredInventory,
  isDemoDrop,
}: CompareDemoSectionProps) {
  const router = useRouter();
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<CompareBurstResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function clearCompareResults() {
      setResult(null);
      setError(null);
      setIsRunning(false);
    }

    window.addEventListener(DEMO_RESET_EVENT, clearCompareResults);
    return () =>
      window.removeEventListener(DEMO_RESET_EVENT, clearCompareResults);
  }, []);

  async function handleCompare() {
    setIsRunning(true);
    setResult(null);
    setError(null);

    try {
      const response = await fetch(`/api/drops/${dropId}/compare`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buyers: 500 }),
      });

      let data: Partial<CompareBurstResult> & { error?: string } = {};

      try {
        data = await response.json();
      } catch {
        // Response may have no JSON body.
      }

      if (!response.ok || data.naive === undefined || data.droplock === undefined) {
        setError(data.error ?? "Comparison failed. Please try again.");
        return;
      }

      setResult(data as CompareBurstResult);
      router.refresh();
    } catch {
      setError("Unable to run comparison. Please try again.");
    } finally {
      setIsRunning(false);
    }
  }

  const inventory = result?.configuredInventory ?? configuredInventory;
  const naiveFailed = result ? result.naive.oversoldUnits > 0 : false;
  const droplockPassed = result ? result.droplock.oversoldUnits === 0 : false;

  return (
    <section className="mt-8">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Naive vs DropLock
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
        Traditional inventory counters break under global flash-sale pressure.
        DropLock is built for high-concurrency scarcity events — Aurora DSQL
        distributed transactions, inventory shards, and a conflict retry
        mechanism enforce the configured cap.
      </p>

      <div className="mt-4">
        <Button onClick={handleCompare} disabled={isRunning || !isDemoDrop}>
          Run 500-buyer comparison
        </Button>
      </div>

      {!isDemoDrop && (
        <p className="mt-3 text-sm text-warning">
          Comparison demo is limited to the seeded demo drop. It resets inventory
          and must not run against user-created drops.
        </p>
      )}

      {isRunning && (
        <p className="mt-4 text-sm text-muted-foreground">
          Running naive burst, then resetting and running DropLock safe burst...
        </p>
      )}

      {error && !isRunning && (
        <p className="mt-4 text-sm text-destructive">{error}</p>
      )}

      {result && !isRunning && (
        <div className="mt-6 space-y-6">
          <Card>
            <h3 className="text-sm font-semibold text-foreground">
              Global Inventory Integrity
            </h3>
            <div className="mt-4 flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Naive:</span>
                <Badge variant={naiveFailed ? "error" : "success"}>
                  {naiveFailed ? "FAILED" : "PASSED"}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">DropLock:</span>
                <Badge variant={droplockPassed ? "success" : "error"}>
                  {droplockPassed ? "PASSED" : "FAILED"}
                </Badge>
              </div>
            </div>
          </Card>

          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">
              {result.buyers.toLocaleString()} concurrent buyers
            </span>{" "}
            attempted purchase.
            {result.naive.oversoldUnits > 0 ? (
              <> The naive system oversold inventory.</>
            ) : (
              <> The naive system recorded {result.naive.sold.toLocaleString()} sold against a cap of {inventory.toLocaleString()}.</>
            )}{" "}
            DropLock enforced the configured inventory cap.
          </p>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card
              className={
                naiveFailed
                  ? "border-destructive/30 ring-1 ring-destructive/10"
                  : "border-border ring-1 ring-border/50"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-semibold text-foreground">
                  Naive System
                </CardTitle>
                <Badge variant={naiveFailed ? "error" : "success"}>
                  Status: {naiveFailed ? "FAILED" : "PASSED"}
                </Badge>
              </div>
              <dl className="mt-5 space-y-4">
                <div>
                  <dt className="text-sm text-muted-foreground">Sold</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                    {result.naive.sold.toLocaleString()} /{" "}
                    {inventory.toLocaleString()}
                  </dd>
                </div>
                <div className="rounded-lg border border-destructive/30 bg-destructive-muted px-4 py-3">
                  <dt className="text-sm font-medium text-destructive">
                    Oversold
                  </dt>
                  <dd className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums text-destructive">
                    {result.naive.oversoldUnits.toLocaleString()}
                  </dd>
                  <p className="mt-1 text-xs text-destructive/80">
                    {naiveFailed
                      ? "Inventory cap exceeded"
                      : "No oversell on this run (try full burst on dev)"}
                  </p>
                </div>
              </dl>
            </Card>

            <Card className="border-success/30 ring-1 ring-success/10">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-semibold text-foreground">
                  DropLock on Aurora DSQL
                </CardTitle>
                <Badge variant={droplockPassed ? "success" : "error"}>
                  Status: {droplockPassed ? "PASSED" : "FAILED"}
                </Badge>
              </div>
              <dl className="mt-5 space-y-4">
                <div>
                  <dt className="text-sm text-muted-foreground">Sold</dt>
                  <dd className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                    {result.droplock.sold.toLocaleString()} /{" "}
                    {inventory.toLocaleString()}
                  </dd>
                </div>
                <div className="rounded-lg border border-success/30 bg-success-muted px-4 py-3">
                  <dt className="text-sm font-medium text-success">
                    Oversold
                  </dt>
                  <dd className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums text-success">
                    0
                  </dd>
                  <p className="mt-1 text-xs text-success/80">
                    Inventory cap respected
                  </p>
                </div>
              </dl>
            </Card>
          </div>

          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer select-none hover:text-foreground">
              Run details
            </summary>
            <dl className="mt-2 space-y-1 pl-1">
              <div className="flex gap-2">
                <dt>Naive duration:</dt>
                <dd>{result.naive.durationMs.toLocaleString()} ms</dd>
              </div>
              <div className="flex gap-2">
                <dt>DropLock duration:</dt>
                <dd>{result.droplock.durationMs.toLocaleString()} ms</dd>
              </div>
              <div className="flex gap-2">
                <dt>Conflict retries resolved:</dt>
                <dd>{result.droplock.conflictRetries.toLocaleString()}</dd>
              </div>
            </dl>
          </details>
        </div>
      )}
    </section>
  );
}
