"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CompareRaceCards } from "@/components/compare-race-cards";
import type { CompareBurstResult } from "@/lib/compare-burst";
import { DEMO_RESET_EVENT } from "@/lib/constants";

interface CompareDemoSectionProps {
  dropId: string;
  configuredInventory: number;
  isDemoDrop: boolean;
}

/** Preview targets while DSQL burst runs — reveal replaces with real numbers. */
function runningPreviewTargets(cap: number) {
  const overshoot = Math.max(5, Math.min(12, Math.round(cap * 0.08)));
  return {
    naiveSold: cap + overshoot,
    droplockSold: cap,
    naiveOversold: overshoot,
  };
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
  const [revealKey, setRevealKey] = useState(0);

  useEffect(() => {
    function clearCompareResults() {
      setResult(null);
      setError(null);
      setIsRunning(false);
      setRevealKey(0);
    }

    window.addEventListener(DEMO_RESET_EVENT, clearCompareResults);
    return () =>
      window.removeEventListener(DEMO_RESET_EVENT, clearCompareResults);
  }, []);

  async function handleCompare() {
    setIsRunning(true);
    setResult(null);
    setError(null);
    setRevealKey((key) => key + 1);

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
      setRevealKey((key) => key + 1);
      router.refresh();
    } catch {
      setError("Unable to run comparison. Please try again.");
    } finally {
      setIsRunning(false);
    }
  }

  const inventory = result?.configuredInventory ?? configuredInventory;
  const naiveFailed = result ? result.naive.oversoldUnits > 0 : true;
  const droplockPassed = result ? result.droplock.oversoldUnits === 0 : true;
  const preview = runningPreviewTargets(inventory);

  const showRace = isRunning || result !== null;
  const raceTargets = result
    ? {
        naiveSold: result.naive.sold,
        droplockSold: result.droplock.sold,
        naiveOversold: result.naive.oversoldUnits,
        naiveFailed: result.naive.oversoldUnits > 0,
        droplockPassed: result.droplock.oversoldUnits === 0,
      }
    : {
        naiveSold: preview.naiveSold,
        droplockSold: preview.droplockSold,
        naiveOversold: preview.naiveOversold,
        naiveFailed: true,
        droplockPassed: true,
      };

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

      {error && !isRunning && (
        <p className="mt-4 text-sm text-destructive">{error}</p>
      )}

      {showRace && (
        <div className="mt-6 space-y-6">
          <Card>
            <h3 className="text-sm font-semibold text-foreground">
              Global Inventory Integrity
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {isRunning ? (
                <>
                  <span className="font-medium text-foreground">
                    500 concurrent buyers
                  </span>{" "}
                  racing on Aurora DSQL — watch naive overshoot the cap while
                  DropLock holds the line.
                </>
              ) : (
                <>
                  <span className="font-medium text-foreground">
                    {result!.buyers.toLocaleString()} concurrent buyers
                  </span>{" "}
                  attempted purchase.
                  {result!.naive.oversoldUnits > 0 ? (
                    <> The naive system oversold inventory.</>
                  ) : (
                    <>
                      {" "}
                      The naive system recorded{" "}
                      {result!.naive.sold.toLocaleString()} sold against a cap of{" "}
                      {inventory.toLocaleString()}.
                    </>
                  )}{" "}
                  DropLock enforced the configured inventory cap.
                </>
              )}
            </p>
            {!isRunning && result && (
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
            )}
          </Card>

          <CompareRaceCards
            cap={inventory}
            naiveSold={raceTargets.naiveSold}
            droplockSold={raceTargets.droplockSold}
            naiveOversold={raceTargets.naiveOversold}
            naiveFailed={raceTargets.naiveFailed}
            droplockPassed={raceTargets.droplockPassed}
            animationKey={revealKey}
            animate
            showBadges={!isRunning}
            naiveDurationMs={result?.naive.durationMs}
            droplockDurationMs={result?.droplock.durationMs}
            conflictRetries={result?.droplock.conflictRetries}
          />

          {result && !isRunning && (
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
          )}
        </div>
      )}
    </section>
  );
}
