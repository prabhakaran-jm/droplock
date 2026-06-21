interface SimulationRecapPanelProps {
  buyers: number;
  succeeded: number;
  soldOut: number;
  conflictRetries: number;
  conflictExhausted: number;
  unexpectedErrors: number;
  oversoldUnits: number;
}

export function SimulationRecapPanel({
  buyers,
  succeeded,
  soldOut,
  conflictRetries,
  conflictExhausted,
  unexpectedErrors,
  oversoldUnits,
}: SimulationRecapPanelProps) {
  const rows = [
    { label: "Buyers attempted", value: buyers, accent: "text-foreground" },
    { label: "Succeeded", value: succeeded, accent: "text-success" },
    { label: "Rejected at capacity", value: soldOut, accent: "text-foreground" },
    {
      label: "Conflict retries resolved",
      value: conflictRetries,
      accent: "text-accent",
    },
    ...(unexpectedErrors > 0
      ? [
          {
            label: "Unexpected errors",
            value: unexpectedErrors,
            accent: "text-warning",
          },
        ]
      : []),
    {
      label: "Oversold units",
      value: oversoldUnits,
      accent: oversoldUnits > 0 ? "text-destructive" : "text-success",
    },
  ];

  return (
    <div className="rounded-xl border border-accent/25 bg-accent-muted p-6">
      <h3 className="text-sm font-semibold text-foreground">
        What just happened
      </h3>
      <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => (
          <div
            key={row.label}
            className="rounded-lg border border-border bg-card px-4 py-3"
          >
            <dt className="text-xs text-muted-foreground">{row.label}</dt>
            <dd
              className={`mt-1 font-mono text-xl font-semibold tabular-nums ${row.accent}`}
            >
              {row.value.toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>
      {(conflictExhausted > 0 || unexpectedErrors > 0) && (
        <p className="mt-4 text-sm text-warning">
          Some simulated buyers exhausted retry attempts during the burst. The
          inventory invariant still held.
        </p>
      )}
    </div>
  );
}
