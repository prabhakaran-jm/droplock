import { bucketUtilization } from "@/lib/buckets";
import type { ReservationBucket } from "@/lib/types";
import { Card, CardTitle } from "./card";

const statusLabels: Record<ReservationBucket["status"], string> = {
  available: "Available",
  full: "Full",
  draining: "Draining",
};

const statusStyles: Record<ReservationBucket["status"], string> = {
  available: "border-zinc-200 bg-white text-zinc-600",
  full: "border-zinc-900 bg-zinc-900 text-white",
  draining: "border-zinc-400 bg-zinc-100 text-zinc-700",
};

function BucketCell({ bucket }: { bucket: ReservationBucket }) {
  const pct = bucketUtilization(bucket);

  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-xs font-medium text-zinc-500">
          Shard {String(bucket.number).padStart(2, "0")}
        </span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${statusStyles[bucket.status]}`}
        >
          {statusLabels[bucket.status]}
        </span>
      </div>

      <p className="mt-3 font-mono text-lg font-semibold tracking-tight text-zinc-900">
        {bucket.reserved}
        <span className="text-zinc-400"> / </span>
        {bucket.capacity}
      </p>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-200">
        <div
          className="h-full rounded-full bg-zinc-900 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
        <span>Capacity {bucket.capacity}</span>
        <span className="font-mono">{pct}%</span>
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
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">
            Inventory is split across {buckets.length} inventory shards so
            concurrent buyers never fight over a single hot row. Each shard
            holds its own slice of the global cap.
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-sm text-zinc-900">
            {totalReserved} / {totalCapacity}
          </p>
          <p className="text-xs text-zinc-500">global reserved</p>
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
