import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { DropLiveSection } from "@/components/drop-live-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DEMO_DROP_ID } from "@/lib/constants";
import { getDropStats } from "@/lib/reservation-engine";
import { dropRepository } from "@/lib/repositories";
import { isStripeCheckoutEnabled } from "@/lib/stripe";

export default async function DropPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const drop = await dropRepository.findById(id);

  if (!drop) notFound();

  const stats = await getDropStats(id);
  if (!stats) notFound();

  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" />
          <div className="relative mx-auto max-w-6xl px-6 py-12">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="live">LIVE DROP</Badge>
              <Badge variant="neutral">Aurora DSQL reservations</Badge>
              <span className="font-mono text-xs text-muted-foreground">
                {drop.id}
              </span>
            </div>

            <h1 className="mt-4 text-balance text-4xl font-semibold tracking-tight text-foreground">
              {drop.name}
            </h1>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              {drop.description}
            </p>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
              Global scarcity event — reservations are enforced against a single
              worldwide cap backed by Aurora DSQL distributed transactions.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-6 py-10">
          <DropLiveSection
            dropId={drop.id}
            price={drop.price}
            initialStats={stats}
            stripeCheckoutEnabled={
              drop.id === DEMO_DROP_ID && isStripeCheckoutEnabled()
            }
          />

          <div className="mt-8 flex flex-wrap gap-3">
            <Button href={`/drop/${drop.id}/dashboard`}>
              View Integrity Dashboard
            </Button>
            <Button href="/create" variant="secondary">
              Create Drop
            </Button>
            <Link
              href="/"
              className="inline-flex items-center px-4 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              ← Back to home
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
