import { Card } from "./card";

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
          </span>
        </li>
        <li>
          <span className="font-medium text-zinc-900">
            {soldOut.toLocaleString()} rejected at capacity
          </span>
        </li>
        <li>
          <span className="font-medium text-zinc-900">
            {conflictRetries.toLocaleString()} conflict retries resolved
          </span>{" "}
          by the conflict retry mechanism
        </li>
        {unexpectedErrors > 0 && (
          <li>
            <span className="font-medium text-zinc-900">
              {unexpectedErrors.toLocaleString()} unexpected errors
            </span>
          </li>
        )}
        <li>
          <span className="font-medium text-zinc-900">
            {oversoldUnits.toLocaleString()} oversold units
          </span>
        </li>
      </ul>
      {(conflictExhausted > 0 || unexpectedErrors > 0) && (
        <p className="mt-4 text-sm text-amber-700">
          Some simulated buyers exhausted retry attempts during the burst. The
          inventory invariant still held.
        </p>
      )}
    </Card>
  );
}
