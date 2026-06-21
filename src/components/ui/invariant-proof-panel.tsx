import type { DropMetrics } from "@/lib/types";
import { Card } from "./card";

interface InvariantProofPanelProps {
  metrics: DropMetrics;
  passed: boolean;
}

export function InvariantProofPanel({
  metrics,
  passed,
}: InvariantProofPanelProps) {
  const { configuredInventory, successfulPurchases, oversoldUnits } = metrics;
  const computedOversold = Math.max(0, successfulPurchases - configuredInventory);

  return (
    <Card>
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-semibold text-foreground">Invariant Proof</h2>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ring-1 ring-inset ${
            passed
              ? "bg-success-muted text-success ring-success/25"
              : "bg-destructive-muted text-destructive ring-destructive/25"
          }`}
        >
          {passed ? "PASSED" : "FAILED"}
        </span>
      </div>

      <p className="mt-2 text-sm text-muted-foreground">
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

        <div className="border-t border-border pt-4">
          <ProofLine
            label="Oversold check"
            expression={`${computedOversold} unit(s) oversold`}
            highlight
          />
        </div>
      </div>

      <div
        className={`mt-6 flex items-center gap-2 rounded-lg border px-4 py-3 ${
          passed
            ? "border-success/25 bg-success-muted"
            : "border-destructive/25 bg-destructive-muted"
        }`}
      >
        <span
          className={`inline-block h-2 w-2 rounded-full ${passed ? "bg-success" : "bg-destructive"}`}
        />
        <span className="text-sm text-foreground">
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
      <p className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p
        className={`mt-1 ${highlight ? "font-semibold text-foreground" : "text-muted-foreground"}`}
      >
        {expression}
      </p>
    </div>
  );
}
