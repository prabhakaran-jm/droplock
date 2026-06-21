import { Card } from "./card";

const steps = [
  {
    label: "Buyer Request",
    detail: "Millions of concurrent buyers worldwide",
  },
  {
    label: "Regional API Route",
    detail: "Stateless Vercel handler, no inventory state",
  },
  {
    label: "Aurora DSQL Transaction",
    detail: "Distributed, strongly consistent commit",
  },
  {
    label: "Inventory Shard",
    detail: "Global cap split across shard rows",
  },
  {
    label: "Order Commit",
    detail: "Reservation persisted transactionally",
  },
  {
    label: "Invariant Audit",
    detail: "Sold ≤ cap proven after every burst",
  },
] as const;

export function ArchitecturePanel() {
  return (
    <Card>
      <h2 className="font-semibold text-foreground">Architecture</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Stateless Vercel API routes accept reservation requests at scale. Aurora
        DSQL shards the global cap and commits orders with distributed
        transactional integrity — no single hot inventory row.
      </p>

      <ol className="mt-6 space-y-0">
        {steps.map((step, i) => (
          <li key={step.label} className="relative flex gap-4 pb-5 last:pb-0">
            {i < steps.length - 1 && (
              <span
                className="absolute left-[15px] top-8 h-[calc(100%-1rem)] w-px bg-border-strong"
                aria-hidden
              />
            )}
            <span className="z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-strong bg-elevated font-mono text-xs font-semibold text-primary">
              {i + 1}
            </span>
            <div className="pt-1">
              <p className="text-sm font-medium text-foreground">
                {step.label}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {step.detail}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
