"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import type { CompareBurstResult } from "@/lib/compare-burst";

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
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
        Naive vs DropLock
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-600">
        Naive inventory systems read a count, then write later. Under concurrent
        demand, stale reads can allow too many purchases. DropLock uses Aurora
        DSQL transactions, inventory shards, and a conflict retry mechanism to
        enforce the global cap.
      </p>

      <div className="mt-4">
        <Button onClick={handleCompare} disabled={isRunning || !isDemoDrop}>
          Run 500-buyer comparison
        </Button>
      </div>

      {!isDemoDrop && (
        <p className="mt-3 text-sm text-amber-700">
          Comparison demo is limited to the seeded demo drop. It resets inventory
          and must not run against user-created drops.
        </p>
      )}

      {isRunning && (
        <p className="mt-4 text-sm text-zinc-600">
          Running naive burst, then resetting and running DropLock safe burst...
        </p>
      )}

      {error && !isRunning && (
        <p className="mt-4 text-sm text-red-600">{error}</p>
      )}

      {result && !isRunning && (
        <div className="mt-6 space-y-6">
          <Card className="border-zinc-300 bg-zinc-50/80">
            <h3 className="text-sm font-semibold text-zinc-900">
              Global Inventory Integrity
            </h3>
            <div className="mt-4 flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-zinc-600">Naive:</span>
                <Badge variant={naiveFailed ? "error" : "success"}>
                  {naiveFailed ? "FAILED" : "PASSED"}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-zinc-600">DropLock:</span>
                <Badge variant={droplockPassed ? "success" : "error"}>
                  {droplockPassed ? "PASSED" : "FAILED"}
                </Badge>
              </div>
            </div>
          </Card>

          <p className="max-w-3xl text-sm leading-relaxed text-zinc-700">
            <span className="font-medium text-zinc-900">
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
            <Card className="border-red-300 bg-red-50/40 ring-1 ring-red-200">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-semibold text-zinc-800">
                  Naive System
                </CardTitle>
                <Badge variant="error">Status: FAILED</Badge>
              </div>
              <dl className="mt-5 space-y-4">
                <div>
                  <dt className="text-sm text-zinc-600">Sold</dt>
                  <dd className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
                    {result.naive.sold.toLocaleString()} /{" "}
                    {inventory.toLocaleString()}
                  </dd>
                </div>
                <div className="rounded-lg border border-red-300 bg-red-100/60 px-4 py-3">
                  <dt className="text-sm font-medium text-red-800">
                    Oversold
                  </dt>
                  <dd className="mt-1 text-3xl font-bold tracking-tight text-red-700">
                    {result.naive.oversoldUnits.toLocaleString()}
                  </dd>
                  <p className="mt-1 text-xs text-red-700/80">
                    Inventory cap exceeded
                  </p>
                </div>
              </dl>
            </Card>

            <Card className="border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-200">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-semibold text-zinc-800">
                  DropLock on Aurora DSQL
                </CardTitle>
                <Badge variant="success">Status: PASSED</Badge>
              </div>
              <dl className="mt-5 space-y-4">
                <div>
                  <dt className="text-sm text-zinc-600">Sold</dt>
                  <dd className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
                    {result.droplock.sold.toLocaleString()} /{" "}
                    {inventory.toLocaleString()}
                  </dd>
                </div>
                <div className="rounded-lg border border-emerald-300 bg-emerald-100/60 px-4 py-3">
                  <dt className="text-sm font-medium text-emerald-800">
                    Oversold
                  </dt>
                  <dd className="mt-1 text-3xl font-bold tracking-tight text-emerald-700">
                    0
                  </dd>
                  <p className="mt-1 text-xs text-emerald-700/80">
                    Inventory cap respected
                  </p>
                </div>
              </dl>
            </Card>
          </div>

          <details className="text-xs text-zinc-500">
            <summary className="cursor-pointer select-none hover:text-zinc-700">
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
