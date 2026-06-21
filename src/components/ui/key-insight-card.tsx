import { Card } from "./card";

export function KeyInsightCard() {
  return (
    <Card className="border-zinc-900 bg-zinc-900 text-white shadow-md">
      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
        Key Insight
      </p>
      <p className="mt-3 text-base leading-relaxed text-zinc-50">
        Million-scale drops need more than one inventory counter. DropLock
        shards the global cap across Aurora DSQL rows so concurrent
        reservations spread instead of colliding on a single hot row.
      </p>
    </Card>
  );
}
