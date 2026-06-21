"use client";

import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { useAnimatedCount } from "@/hooks/use-animated-count";

interface CompareRaceCardsProps {
  cap: number;
  naiveSold: number;
  droplockSold: number;
  naiveOversold: number;
  naiveFailed: boolean;
  droplockPassed: boolean;
  animationKey: string | number;
  animate?: boolean;
  showBadges?: boolean;
  naiveDurationMs?: number;
  droplockDurationMs?: number;
  conflictRetries?: number;
}

function CapBar({
  sold,
  cap,
  variant,
}: {
  sold: number;
  cap: number;
  variant: "naive" | "droplock";
}) {
  const fillPct = cap > 0 ? (sold / cap) * 100 : 0;
  const atCap = sold >= cap;
  const overCap = sold > cap;

  const fillClass =
    variant === "droplock"
      ? "bg-success"
      : overCap
        ? "bg-destructive"
        : atCap
          ? "bg-warning"
          : "bg-muted-foreground/40";

  return (
    <div className="relative mt-3 h-3 overflow-hidden rounded-full bg-muted">
      <div
        className={`h-full rounded-full transition-[width] duration-75 ${fillClass} ${
          overCap && variant === "naive" ? "animate-pulse" : ""
        }`}
        style={{ width: `${Math.min(fillPct, 100)}%` }}
      />
      <div
        className="absolute inset-y-0 w-px bg-foreground/25"
        style={{ left: "100%", transform: "translateX(-1px)" }}
        aria-hidden
      />
      <span className="sr-only">
        {sold} of {cap} sold
      </span>
    </div>
  );
}

function SoldDisplay({
  sold,
  cap,
  variant,
  crossedCap,
}: {
  sold: number;
  cap: number;
  variant: "naive" | "droplock";
  crossedCap: boolean;
}) {
  const overCap = sold > cap;
  const colorClass =
    variant === "droplock"
      ? "text-success"
      : overCap
        ? "text-destructive"
        : sold === cap
          ? "text-warning"
          : "text-foreground";

  return (
    <dd
      className={`mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums transition-colors duration-300 ${colorClass} ${
        crossedCap && variant === "naive" ? "animate-count-pop" : ""
      }`}
    >
      {sold.toLocaleString()}
      <span className="text-lg font-medium text-muted-foreground">
        {" "}
        / {cap.toLocaleString()}
      </span>
    </dd>
  );
}

export function CompareRaceCards({
  cap,
  naiveSold,
  droplockSold,
  naiveOversold,
  naiveFailed,
  droplockPassed,
  animationKey,
  animate = true,
  showBadges = true,
  naiveDurationMs,
  droplockDurationMs,
  conflictRetries,
}: CompareRaceCardsProps) {
  const naiveDuration = animate ? 2800 : 0;
  const droplockDuration = animate ? 2600 : 0;

  const naiveAnim = useAnimatedCount(naiveSold, {
    duration: naiveDuration,
    active: animate,
    resetKey: animationKey,
  });
  const droplockAnim = useAnimatedCount(droplockSold, {
    duration: droplockDuration,
    active: animate,
    resetKey: animationKey,
  });
  const oversoldAnim = useAnimatedCount(naiveOversold, {
    duration: naiveDuration + 400,
    active: animate && naiveOversold > 0,
    resetKey: animationKey,
  });

  const naiveDisplay = animate ? naiveAnim.value : naiveSold;
  const droplockDisplay = animate ? droplockAnim.value : droplockSold;
  const oversoldDisplay = animate ? oversoldAnim.value : naiveOversold;

  const naiveCrossedCap = useMemo(
    () => naiveDisplay >= cap && cap > 0,
    [naiveDisplay, cap],
  );
  const badgesReady =
    showBadges && (!animate || (naiveAnim.isComplete && droplockAnim.isComplete));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card
        className={
          badgesReady && naiveFailed
            ? "border-destructive/30 ring-1 ring-destructive/10"
            : "border-border ring-1 ring-border/50"
        }
      >
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="font-semibold text-foreground">
            Naive System
          </CardTitle>
          {badgesReady ? (
            <Badge variant={naiveFailed ? "error" : "success"}>
              {naiveFailed ? "FAILED" : "PASSED"}
            </Badge>
          ) : (
            <Badge variant="live">Racing…</Badge>
          )}
        </div>

        <dl className="mt-5 space-y-4">
          <div>
            <dt className="text-sm text-muted-foreground">Sold</dt>
            <SoldDisplay
              sold={naiveDisplay}
              cap={cap}
              variant="naive"
              crossedCap={naiveCrossedCap}
            />
            <CapBar sold={naiveDisplay} cap={cap} variant="naive" />
            {naiveCrossedCap && naiveFailed && (
              <p className="mt-2 text-xs font-medium text-destructive">
                Cap exceeded — inventory drift
              </p>
            )}
          </div>

          <div
            className={`rounded-lg border px-4 py-3 transition-colors duration-500 ${
              naiveCrossedCap && naiveFailed
                ? "border-destructive/30 bg-destructive-muted"
                : "border-border bg-muted/50"
            }`}
          >
            <dt className="text-sm font-medium text-destructive">Oversold</dt>
            <dd className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums text-destructive">
              {oversoldDisplay.toLocaleString()}
            </dd>
            <p className="mt-1 text-xs text-destructive/80">
              {naiveFailed
                ? "Inventory cap exceeded"
                : "No oversell on this run"}
            </p>
          </div>
        </dl>

        {naiveDurationMs !== undefined && badgesReady && (
          <p className="mt-3 font-mono text-xs text-muted-foreground">
            {naiveDurationMs.toLocaleString()} ms
          </p>
        )}
      </Card>

      <Card
        className={
          badgesReady && droplockPassed
            ? "border-success/30 ring-1 ring-success/10"
            : "border-border ring-1 ring-border/50"
        }
      >
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="font-semibold text-foreground">
            DropLock on Aurora DSQL
          </CardTitle>
          {badgesReady ? (
            <Badge variant={droplockPassed ? "success" : "error"}>
              {droplockPassed ? "PASSED" : "FAILED"}
            </Badge>
          ) : (
            <Badge variant="live">Holding cap…</Badge>
          )}
        </div>

        <dl className="mt-5 space-y-4">
          <div>
            <dt className="text-sm text-muted-foreground">Sold</dt>
            <SoldDisplay
              sold={droplockDisplay}
              cap={cap}
              variant="droplock"
              crossedCap={false}
            />
            <CapBar sold={droplockDisplay} cap={cap} variant="droplock" />
            {droplockDisplay >= cap && (
              <p className="mt-2 text-xs font-medium text-success">
                Cap held — zero oversell
              </p>
            )}
          </div>

          <div className="rounded-lg border border-success/30 bg-success-muted px-4 py-3">
            <dt className="text-sm font-medium text-success">Oversold</dt>
            <dd className="mt-1 font-mono text-3xl font-bold tracking-tight tabular-nums text-success">
              0
            </dd>
            <p className="mt-1 text-xs text-success/80">
              Inventory cap respected
            </p>
          </div>
        </dl>

        {droplockDurationMs !== undefined && badgesReady && (
          <p className="mt-3 font-mono text-xs text-muted-foreground">
            {droplockDurationMs.toLocaleString()} ms
            {conflictRetries !== undefined && conflictRetries > 0 && (
              <> · {conflictRetries.toLocaleString()} OCC retries</>
            )}
          </p>
        )}
      </Card>
    </div>
  );
}
