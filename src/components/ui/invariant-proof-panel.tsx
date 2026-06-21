import type { DropMetrics } from "@/lib/types";
import { Card } from "./card";

interface InvariantProofPanelProps {
  metrics: DropMetrics;
  passed: boolean;
}

export function InvariantProofPanel({ metrics, passed }: InvariantProofPanelProps) {
  const { configuredInventory, successfulPurchases, oversoldUnits } = metrics;
  const computedOversold = Math.max(0, successfulPurchases - configuredInventory);

  return (
    <Card>
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-semibold text-zinc-900">Invariant Proof</h2>
        <span
          className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-medium ${
            passed
              ? "border-zinc-900 bg-zinc-900 text-white"
              : "border-red-600 bg-red-600 text-white"
          }`}
        >
          {passed ? "PASSED" : "FAILED"}
        </span>
      </div>

      <p className="mt-2 text-sm text-zinc-600">
        Post-commit audit confirming purchases never exceed the global inventory
        cap.
      </p>

      <div className="mt-6 space-y-4 text-sm">
        <ProofLine
          label="The rule"
          expression="Successful purchases must stay at or below configured inventory"
        />
        <ProofLine
          label="Right now"
          expression={`${successfulPurchases} purchases out of ${configuredInventory} units allowed`}
          highlight
        />
        <ProofLine
          label="Result"
          expression={passed ? "PASSED — no overselling" : "FAILED — cap exceeded"}
          highlight
        />

        <div className="border-t border-zinc-200 pt-4">
          <ProofLine
            label="Oversold check"
            expression={`${computedOversold} unit(s) oversold`}
            highlight
          />
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3">
        <span
          className={`inline-block h-2 w-2 rounded-full ${passed ? "bg-zinc-900" : "bg-red-600"}`}
        />
        <span className="text-sm text-zinc-700">
          {passed
            ? "No overselling detected — distributed inventory invariant holds"
            : `${oversoldUnits} unit(s) oversold — invariant violated`}
        </span>
      </div>
    </Card>
  );
}

function ProofLine({
  label,
  expression,
  highlight = false,
}: {
  label: string;
  expression: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-zinc-400">{label}</p>
      <p
        className={`mt-1 ${highlight ? "font-semibold text-zinc-900" : "text-zinc-700"}`}
      >
        {expression}
      </p>
    </div>
  );
}
