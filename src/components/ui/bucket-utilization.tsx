import { Card, CardTitle } from "./card";

interface BucketUtilizationProps {
  used: number;
  size: number;
  label?: string;
}

export function BucketUtilization({
  used,
  size,
  label = "Reservation Bucket",
}: BucketUtilizationProps) {
  const pct = size > 0 ? Math.min(100, Math.round((used / size) * 100)) : 0;

  return (
    <Card>
      <div className="flex items-center justify-between">
        <CardTitle>{label}</CardTitle>
        <span className="font-mono text-sm text-zinc-600">
          {used} / {size}
        </span>
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-zinc-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        {pct}% utilized — Aurora DSQL reservation pool for flash-sale concurrency
      </p>
    </Card>
  );
}
