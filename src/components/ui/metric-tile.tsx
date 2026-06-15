import { Card, CardTitle } from "./card";

interface MetricTileProps {
  label: string;
  value: string | number;
  hint?: string;
  accent?: "default" | "success" | "warning" | "error";
}

const accentColors = {
  default: "text-zinc-900",
  success: "text-emerald-600",
  warning: "text-amber-600",
  error: "text-red-600",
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
        className={`mt-2 text-3xl font-semibold tracking-tight ${accentColors[accent]}`}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </Card>
  );
}
