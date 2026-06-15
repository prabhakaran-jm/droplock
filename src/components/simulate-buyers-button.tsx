"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { simulateBuyers } from "@/lib/actions";
import { Button } from "@/components/ui/button";

const BURST_OPTIONS = [
  { count: 25, label: "Simulate 25 buyers" },
  { count: 500, label: "Simulate 500 buyers" },
  { count: 5000, label: "Simulate 5,000 buyers" },
] as const;

export function SimulateBuyersButton({ dropId }: { dropId: string }) {
  const router = useRouter();
  const [summary, setSummary] = useState<string | null>(null);
  const [activeCount, setActiveCount] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSimulate(count: number) {
    setActiveCount(count);
    startTransition(async () => {
      const result = await simulateBuyers(dropId, count);
      setSummary(
        `Flash-sale burst: ${result.attempted.toLocaleString()} attempts — ${result.succeeded.toLocaleString()} reserved, ${result.rejected.toLocaleString()} rejected at capacity`,
      );
      setActiveCount(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {BURST_OPTIONS.map(({ count, label }) => (
          <Button
            key={count}
            variant="secondary"
            onClick={() => handleSimulate(count)}
            disabled={isPending}
          >
            {isPending && activeCount === count ? "Simulating…" : label}
          </Button>
        ))}
      </div>
      {summary && <p className="text-sm text-zinc-600">{summary}</p>}
    </div>
  );
}
