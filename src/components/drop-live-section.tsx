"use client";

import { useState } from "react";
import { PurchaseButton } from "@/components/purchase-button";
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

  function applyStats(nextStats: DropStats) {
    setStats(nextStats);
    if (nextStats.remainingInventory === 0) {
      setSoldOut(true);
    }
  }

  async function refreshStats() {
    const response = await fetch(`/api/drops/${dropId}/stats`);
    if (!response.ok) return;

    const nextStats = (await response.json()) as DropStats;
    applyStats(nextStats);
  }

  function handleSoldOut() {
    setSoldOut(true);
  }

  return (
    <>
      <div className="mt-8 grid gap-6 sm:grid-cols-3">
        <Card>
          <CardTitle>Price</CardTitle>
          <CardValue>${price.toFixed(2)}</CardValue>
        </Card>
        <Card>
          <CardTitle>Remaining</CardTitle>
          <CardValue>{stats.remainingInventory}</CardValue>
          <p className="mt-1 text-xs text-zinc-500">
            of {stats.configuredInventory} global units
          </p>
        </Card>
        <Card>
          <CardTitle>Successful Purchases</CardTitle>
          <CardValue>{stats.successfulPurchases}</CardValue>
        </Card>
      </div>

      <Card className="mt-8">
        <h2 className="font-semibold text-zinc-900">Purchase</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Attempt a single purchase against the global inventory lock.
        </p>
        <div className="mt-4">
          <PurchaseButton
            dropId={dropId}
            soldOut={soldOut}
            onSuccess={refreshStats}
            onSoldOut={handleSoldOut}
          />
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="font-semibold text-zinc-900">Flash-Sale Simulation</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Simulate a flash-sale burst of concurrent purchase attempts.
        </p>
        <div className="mt-4">
          <SimulateBuyersButton dropId={dropId} onComplete={refreshStats} />
        </div>
      </Card>
    </>
  );
}
