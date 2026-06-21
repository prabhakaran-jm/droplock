import { Card } from "./card";

export function KeyInsightCard() {
  return (
    <Card className="border-zinc-900 bg-zinc-900 text-white shadow-md">
      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
        Key Insight
      </p>
      <p className="mt-3 text-base leading-relaxed text-zinc-50">
        Instead of one global inventory counter, DropLock distributes inventory
        into inventory shards to avoid hot-row contention under Aurora DSQL.
      </p>
    </Card>
  );
}
