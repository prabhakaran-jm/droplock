import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { PurchaseButton } from "@/components/purchase-button";
import { SimulateBuyersButton } from "@/components/simulate-buyers-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, CardValue } from "@/components/ui/card";
import { getDrop, remainingInventory } from "@/lib/store";

export default async function DropPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const drop = getDrop(id);

  if (!drop) notFound();

  const remaining = remainingInventory(drop.metrics);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl flex-1 px-6 py-12">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant={drop.status === "live" ? "live" : "neutral"}>
            {drop.status.toUpperCase()}
          </Badge>
          <span className="font-mono text-xs text-zinc-400">{drop.id}</span>
        </div>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-900">
          {drop.name}
        </h1>
        <p className="mt-2 max-w-2xl text-zinc-600">{drop.description}</p>

        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          <Card>
            <CardTitle>Price</CardTitle>
            <CardValue>${drop.price.toFixed(2)}</CardValue>
          </Card>
          <Card>
            <CardTitle>Remaining</CardTitle>
            <CardValue>{remaining}</CardValue>
            <p className="mt-1 text-xs text-zinc-500">
              of {drop.metrics.configuredInventory} global units
            </p>
          </Card>
          <Card>
            <CardTitle>Successful Purchases</CardTitle>
            <CardValue>{drop.metrics.successfulPurchases}</CardValue>
          </Card>
        </div>

        <Card className="mt-8">
          <h2 className="font-semibold text-zinc-900">Purchase</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Attempt a single purchase against the global inventory lock.
          </p>
          <div className="mt-4">
            <PurchaseButton dropId={drop.id} />
          </div>
        </Card>

        <Card className="mt-6">
          <h2 className="font-semibold text-zinc-900">Flash-Sale Simulation</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Simulate 25 concurrent buyers to stress-test reservation buckets.
          </p>
          <div className="mt-4">
            <SimulateBuyersButton dropId={drop.id} />
          </div>
        </Card>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button href={`/drop/${drop.id}/dashboard`}>
            View Integrity Dashboard
          </Button>
          <Button href="/create" variant="secondary">
            Create Drop
          </Button>
          <Link
            href="/"
            className="inline-flex items-center px-4 py-2.5 text-sm font-medium text-zinc-600 hover:text-zinc-900"
          >
            ← Back to home
          </Link>
        </div>
      </main>
    </>
  );
}
