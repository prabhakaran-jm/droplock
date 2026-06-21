import { Card } from "./card";

const blocks = [
  {
    title: "Problem",
    body: "Global flash sales fail under concurrency — overselling is common in distributed systems.",
  },
  {
    title: "Solution",
    body: "DropLock uses Aurora DSQL with bucketed reservation sharding to enforce a global inventory invariant under high contention.",
  },
  {
    title: "Guarantee",
    body: "The system guarantees: successfulPurchases ≤ configuredInventory",
  },
] as const;

export function SystemExplanationPanel() {
  return (
    <section>
      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
        System Explanation
      </h2>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {blocks.map((block) => (
          <Card key={block.title}>
            <h3 className="text-sm font-semibold text-zinc-900">{block.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">{block.body}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}
