"use client";

import { useState } from "react";
import { PurchaseButton } from "@/components/purchase-button";
import { ResetDemoButton } from "@/components/reset-demo-button";
import { SimulateBuyersButton } from "@/components/simulate-buyers-button";
import { Card, CardTitle, CardValue } from "@/components/ui/card";
import type { DropStats } from "@/lib/reservation-engine";

interface DropLiveSectionProps {
  dropId: string;
  price: number;
  initialStats: DropStats;
}

export function DropLiveSection({
  dropId,
  price,
  initialStats,
}: DropLiveSectionProps) {
  const [stats, setStats] = useState(initialStats);
  const [soldOut, setSoldOut] = useState(initialStats.remainingInventory === 0);
  const [resetToken, setResetToken] = useState(0);

  function applyStats(nextStats: DropStats) {
    setStats(nextStats);
    setSoldOut(nextStats.remainingInventory === 0);
  }

  async function refreshStats() {
    const response = await fetch(`/api/drops/${dropId}/stats`);
    if (!response.ok) return;

    const nextStats = (await response.json()) as DropStats;
    applyStats(nextStats);
  }

  async function handleReset(nextStats: DropStats) {
    applyStats(nextStats);
    setResetToken((token) => token + 1);
  }

  function handleSoldOut() {
    setSoldOut(true);
  }

  return (
    <>
      <div className="mt-8 grid gap-6 sm:grid-cols-3">
        <Card>
          <CardTitle>Price</CardTitle>
          <CardValue className="font-mono tabular-nums">
            ${price.toFixed(2)}
          </CardValue>
        </Card>
        <Card>
          <CardTitle>Remaining cap</CardTitle>
          <CardValue className="font-mono tabular-nums !text-primary">
            {stats.remainingInventory}
          </CardValue>
          <p className="mt-1 text-xs text-muted-foreground">
            of {stats.configuredInventory} global units
          </p>
        </Card>
        <Card>
          <CardTitle>Reservations confirmed</CardTitle>
          <CardValue className="font-mono tabular-nums">
            {stats.successfulPurchases}
          </CardValue>
        </Card>
      </div>

      <Card className="mt-8">
        <h2 className="font-semibold text-foreground">
          Reserve from the global cap
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Each click attempts a real Aurora DSQL-backed reservation against the
          worldwide inventory limit. Successful reservations are committed
          transactionally — no in-memory counters, no regional drift.
        </p>
        <div className="mt-4">
          <PurchaseButton
            key={resetToken}
            dropId={dropId}
            soldOut={soldOut}
            onSuccess={refreshStats}
            onSoldOut={handleSoldOut}
          />
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="font-semibold text-foreground">Flash-sale simulation</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Simulate concurrent buyers racing for the same global cap — the same
          pressure as a million-scale ticket or item drop.
        </p>
        <div className="mt-4">
          <SimulateBuyersButton
            key={resetToken}
            dropId={dropId}
            onComplete={refreshStats}
          />
        </div>
      </Card>

      <div className="mt-6">
        <ResetDemoButton dropId={dropId} onReset={handleReset} />
      </div>
    </>
  );
}
