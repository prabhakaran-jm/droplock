import { Card } from "./card";

const blocks = [
  {
    title: "Problem",
    body: "Global scarcity events — tickets, game items, sneakers, creator drops — fail when concurrent demand oversells a shared cap.",
  },
  {
    title: "Solution",
    body: "DropLock uses Aurora DSQL with sharded reservations and distributed transactions so million-scale bursts cannot exceed configured inventory.",
  },
  {
    title: "Guarantee",
    body: "Successful reservations ≤ configured global cap — provable from the audit trail after every burst.",
  },
] as const;

export function SystemExplanationPanel() {
  return (
    <section>
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        System Explanation
      </h2>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {blocks.map((block) => (
          <Card key={block.title}>
            <h3 className="text-sm font-semibold text-foreground">
              {block.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {block.body}
            </p>
          </Card>
        ))}
      </div>
    </section>
  );
}
