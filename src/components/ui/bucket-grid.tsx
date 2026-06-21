import { bucketUtilization } from "@/lib/buckets";
import type { ReservationBucket } from "@/lib/types";
import { Card, CardTitle } from "./card";

const statusLabels: Record<ReservationBucket["status"], string> = {
  available: "Available",
  full: "Full",
  draining: "Draining",
};

const statusStyles: Record<ReservationBucket["status"], string> = {
  available: "border-border-strong bg-muted text-muted-foreground",
  full: "border-primary/40 bg-primary-muted text-primary",
  draining: "border-warning/40 bg-warning-muted text-warning",
};

const barStyles: Record<ReservationBucket["status"], string> = {
  available: "bg-muted-foreground/40",
  full: "bg-primary",
  draining: "bg-warning",
};

function BucketCell({ bucket }: { bucket: ReservationBucket }) {
  const pct = bucketUtilization(bucket);

  return (
    <div className="rounded-lg border border-border bg-elevated p-4 transition-colors hover:border-border-strong">
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-xs font-medium text-muted-foreground">
          Shard {String(bucket.number).padStart(2, "0")}
        </span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${statusStyles[bucket.status]}`}
        >
          {statusLabels[bucket.status]}
        </span>
      </div>

      <p className="mt-3 font-mono text-lg font-semibold tracking-tight tabular-nums text-foreground">
        {bucket.reserved}
        <span className="text-muted-foreground"> / </span>
        {bucket.capacity}
      </p>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barStyles[bucket.status]}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>Capacity {bucket.capacity}</span>
        <span className="font-mono tabular-nums">{pct}%</span>
      </div>
    </div>
  );
}

export function BucketGrid({ buckets }: { buckets: ReservationBucket[] }) {
  const totalReserved = buckets.reduce((sum, b) => sum + b.reserved, 0);
  const totalCapacity = buckets.reduce((sum, b) => sum + b.capacity, 0);

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <CardTitle>Inventory Shard Grid</CardTitle>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Inventory is split across {buckets.length} inventory shards so
            concurrent buyers never fight over a single hot row. Each shard
            holds its own slice of the global cap.
          </p>
        </div>
        <div className="rounded-lg border border-border bg-elevated px-4 py-2 text-right">
          <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
            {totalReserved} / {totalCapacity}
          </p>
          <p className="text-xs text-muted-foreground">global reserved</p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {buckets.map((bucket) => (
          <BucketCell key={bucket.number} bucket={bucket} />
        ))}
      </div>
    </Card>
  );
}
