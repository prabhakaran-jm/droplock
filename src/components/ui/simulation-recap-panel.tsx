import { Card } from "./card";

interface SimulationRecapPanelProps {
  buyers: number;
  succeeded: number;
  failed: number;
  oversoldUnits: number;
  conflictRetries: number;
}

export function SimulationRecapPanel({
  buyers,
  succeeded,
  failed,
  oversoldUnits,
  conflictRetries,
}: SimulationRecapPanelProps) {
  return (
    <Card className="border-sky-200 bg-sky-50/50">
      <h3 className="text-sm font-semibold text-zinc-900">What just happened</h3>
      <ul className="mt-4 space-y-2 text-sm leading-relaxed text-zinc-700">
        <li>
          <span className="font-medium text-zinc-900">
            {buyers.toLocaleString()} buyers
          </span>{" "}
          attempted purchase
        </li>
        <li>
          <span className="font-medium text-zinc-900">
            {succeeded.toLocaleString()} succeeded
          </span>{" "}
          (inventory cap)
        </li>
        <li>
          <span className="font-medium text-zinc-900">
            {failed.toLocaleString()} rejected
          </span>
        </li>
        <li>
          <span className="font-medium text-zinc-900">
            {oversoldUnits.toLocaleString()} oversold units
          </span>
        </li>
        <li>
          <span className="font-medium text-zinc-900">
            {conflictRetries.toLocaleString()} conflict retries
          </span>{" "}
          resolved by the conflict retry mechanism
        </li>
      </ul>
    </Card>
  );
}
