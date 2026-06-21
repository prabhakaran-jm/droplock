export function KeyInsightCard() {
  return (
    <div className="relative overflow-hidden rounded-xl border border-primary/30 bg-card p-6">
      <div className="pointer-events-none absolute inset-0 bg-glow opacity-60" />
      <div className="relative">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Key Insight
        </p>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-foreground">
          Million-scale drops need more than one inventory counter. DropLock
          shards the global cap across Aurora DSQL rows so concurrent
          reservations spread instead of colliding on a single hot row — and
          distributed transactions keep the cap strongly consistent worldwide.
        </p>
      </div>
    </div>
  );
}
