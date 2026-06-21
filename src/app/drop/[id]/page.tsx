import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { DropLiveSection } from "@/components/drop-live-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDropStats } from "@/lib/reservation-engine";
import { dropRepository } from "@/lib/repositories";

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
      <main className="mx-auto max-w-6xl flex-1 px-6 py-12">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="live">LIVE DROP</Badge>
          <Badge variant="neutral">Aurora DSQL reservations</Badge>
          <span className="font-mono text-xs text-zinc-400">{drop.id}</span>
        </div>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-900">
          {drop.name}
        </h1>
        <p className="mt-2 max-w-2xl text-zinc-600">{drop.description}</p>
        <p className="mt-3 max-w-2xl text-sm text-zinc-500">
          Global scarcity event — reservations are enforced against a single
          worldwide cap backed by Aurora DSQL.
        </p>

        <DropLiveSection
          dropId={drop.id}
          price={drop.price}
          initialStats={stats}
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
            className="inline-flex items-center px-4 py-2.5 text-sm font-medium text-zinc-600 hover:text-zinc-900"
          >
            ← Back to home
          </Link>
        </div>
      </main>
    </>
  );
}
