import { Card } from "./card";

const points = [
  {
    title: "Inventory shards",
    body: "Each drop splits its global cap across shard rows so concurrent writes spread instead of hammering one hot counter.",
  },
  {
    title: "Aurora DSQL transactions",
    body: "Distributed, conditional updates enforce the cap inside the database. Successful reservations commit only when capacity remains.",
  },
  {
    title: "Stateless Vercel API routes",
    body: "Frontend and API handlers hold no inventory state. They scale horizontally while DSQL remains the single source of truth.",
  },
  {
    title: "Audit trail after every burst",
    body: "Purchase attempts, conflict retries resolved, and oversold units are recorded so the invariant can be verified after flash-sale load.",
  },
] as const;

export function HowThisScalesPanel() {
  return (
    <section>
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        How this scales
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {points.map((point) => (
          <Card key={point.title}>
            <h3 className="text-sm font-semibold text-foreground">
              {point.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {point.body}
            </p>
          </Card>
        ))}
      </div>
    </section>
  );
}
