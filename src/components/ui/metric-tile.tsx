import { Card, CardTitle } from "./card";

interface MetricTileProps {
  label: string;
  value: string | number;
  hint?: string;
  accent?: "default" | "success" | "warning" | "error";
}

const accentColors = {
  default: "text-foreground",
  success: "text-success",
  warning: "text-warning",
  error: "text-destructive",
};

export function MetricTile({
  label,
  value,
  hint,
  accent = "default",
}: MetricTileProps) {
  return (
    <Card>
      <CardTitle>{label}</CardTitle>
      <p
        className={`mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums ${accentColors[accent]}`}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}
