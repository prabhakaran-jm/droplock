"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { simulateBuyers } from "@/lib/actions";
import { Button } from "@/components/ui/button";

export function SimulateBuyersButton({ dropId }: { dropId: string }) {
  const router = useRouter();
  const [summary, setSummary] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSimulate() {
    startTransition(async () => {
      const { results } = await simulateBuyers(dropId, 25);
      const succeeded = results.filter((r) => r.success).length;
      const failed = results.length - succeeded;
      setSummary(
        `Simulated 25 concurrent buyers — ${succeeded} succeeded, ${failed} rejected`,
      );
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <Button
        variant="secondary"
        onClick={handleSimulate}
        disabled={isPending}
        className="w-full sm:w-auto"
      >
        {isPending ? "Simulating…" : "Simulate Buyers"}
      </Button>
      {summary && <p className="text-sm text-zinc-600">{summary}</p>}
    </div>
  );
}
