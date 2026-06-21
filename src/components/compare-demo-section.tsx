"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, CardValue } from "@/components/ui/card";
import type { CompareBurstResult } from "@/lib/compare-burst";

interface CompareDemoSectionProps {
  dropId: string;
  configuredInventory: number;
}

export function CompareDemoSection({
  dropId,
  configuredInventory,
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
        <Button onClick={handleCompare} disabled={isRunning}>
          Run 500-buyer comparison
        </Button>
      </div>

      {isRunning && (
        <p className="mt-4 text-sm text-zinc-600">
          Running naive burst, then resetting and running DropLock safe burst...
        </p>
      )}

      {error && !isRunning && (
        <p className="mt-4 text-sm text-red-600">{error}</p>
      )}

      {result && !isRunning && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card className="border-red-200 bg-red-50/30">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-zinc-700">Naive Counter</CardTitle>
              <Badge variant={naiveFailed ? "error" : "success"}>
                Status: {naiveFailed ? "FAILED" : "PASSED"}
              </Badge>
            </div>
            <CardValue className="mt-4">
              {result.naive.sold.toLocaleString()} /{" "}
              {inventory.toLocaleString()}
            </CardValue>
            <p className="mt-1 text-sm text-zinc-600">Sold</p>
            <dl className="mt-4 space-y-2 text-sm text-zinc-700">
              <div className="flex justify-between gap-4">
                <dt>Oversold Units</dt>
                <dd className="font-medium text-zinc-900">
                  {result.naive.oversoldUnits.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Duration</dt>
                <dd className="font-medium text-zinc-900">
                  {result.naive.durationMs.toLocaleString()} ms
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="border-emerald-200 bg-emerald-50/30">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-zinc-700">
                DropLock on Aurora DSQL
              </CardTitle>
              <Badge variant={droplockPassed ? "success" : "error"}>
                Status: {droplockPassed ? "PASSED" : "FAILED"}
              </Badge>
            </div>
            <CardValue className="mt-4">
              {result.droplock.sold.toLocaleString()} /{" "}
              {inventory.toLocaleString()}
            </CardValue>
            <p className="mt-1 text-sm text-zinc-600">Sold</p>
            <dl className="mt-4 space-y-2 text-sm text-zinc-700">
              <div className="flex justify-between gap-4">
                <dt>Oversold Units</dt>
                <dd className="font-medium text-zinc-900">
                  {result.droplock.oversoldUnits.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Conflict retries resolved</dt>
                <dd className="font-medium text-zinc-900">
                  {result.droplock.conflictRetries.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Duration</dt>
                <dd className="font-medium text-zinc-900">
                  {result.droplock.durationMs.toLocaleString()} ms
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      )}
    </section>
  );
}
