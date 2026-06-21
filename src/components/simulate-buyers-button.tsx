"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SimulationRecapPanel } from "@/components/ui/simulation-recap-panel";
import type { SimulateBurstResult } from "@/lib/reservation-engine";

const BURST_OPTIONS = [
  { count: 25, label: "Simulate 25 buyers" },
  { count: 500, label: "Simulate 500 buyers" },
  { count: 5000, label: "Simulate 5,000 buyers" },
] as const;

interface SimulateBuyersButtonProps {
  dropId: string;
  onComplete?: () => void | Promise<void>;
}

export function SimulateBuyersButton({
  dropId,
  onComplete,
}: SimulateBuyersButtonProps) {
  const [recap, setRecap] = useState<SimulateBurstResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSimulate(count: number) {
    setIsRunning(true);
    setRecap(null);
    setError(null);

    try {
      const response = await fetch(`/api/drops/${dropId}/simulate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buyers: count }),
      });

      let data: Partial<SimulateBurstResult> & { error?: string } = {};

      try {
        data = await response.json();
      } catch {
        // Response may have no JSON body.
      }

      if (!response.ok || !data.stats) {
        setError(data.error ?? "Simulation failed. Please try again.");
        return;
      }

      setRecap(data as SimulateBurstResult);
      await onComplete?.();
    } catch {
      setError("Unable to run simulation. Please try again.");
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {BURST_OPTIONS.map(({ count, label }) => (
          <Button
            key={count}
            variant="secondary"
            onClick={() => handleSimulate(count)}
            disabled={isRunning}
          >
            {label}
          </Button>
        ))}
      </div>
      {isRunning && (
        <p className="text-sm text-muted-foreground">
          Running flash-sale burst...
        </p>
      )}
      {recap && !isRunning && (
        <>
          <p className="text-sm text-muted-foreground">
            Simulated {recap.buyers.toLocaleString()} buyers —{" "}
            {recap.succeeded.toLocaleString()} succeeded,{" "}
            {recap.soldOut.toLocaleString()} rejected at capacity
            {recap.limitReached > 0
              ? `, ${recap.limitReached.toLocaleString()} at buyer limit`
              : ""}
            {recap.conflictExhausted > 0
              ? `, ${recap.conflictExhausted.toLocaleString()} retry exhaustion`
              : ""}
            {recap.unexpectedErrors > 0
              ? `, ${recap.unexpectedErrors.toLocaleString()} unexpected`
              : ""}
            {" "}
            ({recap.durationMs.toLocaleString()} ms)
          </p>
          <SimulationRecapPanel
            buyers={recap.buyers}
            succeeded={recap.succeeded}
            soldOut={recap.soldOut}
            conflictRetries={recap.stats.conflictRetries}
            conflictExhausted={recap.conflictExhausted}
            unexpectedErrors={recap.unexpectedErrors}
            oversoldUnits={recap.stats.oversoldUnits}
          />
        </>
      )}
      {error && !isRunning && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  );
}
