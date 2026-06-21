"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DEMO_RESET_EVENT } from "@/lib/constants";
import type { DropStats } from "@/lib/reservation-engine";

interface ResetDemoButtonProps {
  dropId: string;
  onReset?: (stats: DropStats) => void | Promise<void>;
}

export function ResetDemoButton({ dropId, onReset }: ResetDemoButtonProps) {
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleReset() {
    setIsResetting(true);
    setError(null);

    try {
      const response = await fetch(`/api/drops/${dropId}/reset`, {
        method: "POST",
      });

      let data: { stats?: DropStats; error?: string } = {};
      try {
        data = await response.json();
      } catch {
        // Response may have no JSON body.
      }

      if (!response.ok || !data.stats) {
        setError(data.error ?? "Reset failed. Please try again.");
        return;
      }

      await onReset?.(data.stats);
      window.dispatchEvent(new Event(DEMO_RESET_EVENT));
    } catch {
      setError("Unable to reset demo drop. Please try again.");
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <div className="rounded-lg border border-dashed border-border-strong bg-muted p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Demo only
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Clear orders and purchase attempts, then restore full inventory so you
        can rerun the flash-sale simulation.
      </p>
      <Button
        variant="secondary"
        onClick={handleReset}
        disabled={isResetting}
        className="mt-3"
      >
        {isResetting ? "Resetting..." : "Reset Demo Drop"}
      </Button>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}
