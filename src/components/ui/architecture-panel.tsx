import { Card } from "./card";

const steps = [
  "Buyer Request",
  "Regional API Route",
  "Aurora DSQL Transaction",
  "Inventory Shard",
  "Order Commit",
  "Invariant Audit",
];

export function ArchitecturePanel() {
  return (
    <Card>
      <h2 className="font-semibold text-zinc-900">Architecture</h2>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600">
        Stateless Vercel API routes accept reservation requests at scale.
        Aurora DSQL shards the global cap and commits orders with transactional
        integrity — no single hot inventory row.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {steps.map((step, i) => (
          <div key={step} className="flex items-center gap-2">
            <span className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-800">
              {step}
            </span>
            {i < steps.length - 1 && (
              <span className="text-zinc-300" aria-hidden>
                →
              </span>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
