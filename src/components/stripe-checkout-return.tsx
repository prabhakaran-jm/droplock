"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";

const SUCCESS_MESSAGE =
  "Test payment complete — inventory reserved globally via Aurora DSQL";
const SOLD_OUT_MESSAGE = "Sold out — global inventory cap reached";
const LIMIT_MESSAGE = "Purchase limit reached — one per buyer for this drop";

interface StripeCheckoutReturnProps {
  dropId: string;
  onComplete?: () => void | Promise<void>;
  onSoldOut?: () => void;
}

export function StripeCheckoutReturn({
  dropId,
  onComplete,
  onSoldOut,
}: StripeCheckoutReturnProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const fulfilledSessionRef = useRef<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const stripeState = searchParams.get("stripe");
    const sessionId = searchParams.get("session_id");

    if (stripeState === "cancel") {
      setMessage("Stripe checkout canceled — no reservation was made.");
      router.replace(`/drop/${dropId}`, { scroll: false });
      return;
    }

    if (stripeState !== "success" || !sessionId) return;
    if (fulfilledSessionRef.current === sessionId) return;

    fulfilledSessionRef.current = sessionId;
    setIsLoading(true);

    void (async () => {
      try {
        const response = await fetch(`/api/drops/${dropId}/checkout/fulfill`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });

        const data = (await response.json()) as {
          success?: boolean;
          message?: string;
          orderId?: string;
        };

        if (response.status === 201 || response.status === 200) {
          setMessage(SUCCESS_MESSAGE);
          setOrderId(data.orderId ?? null);
          await onComplete?.();
        } else if (response.status === 409) {
          setMessage(SOLD_OUT_MESSAGE);
          onSoldOut?.();
        } else if (response.status === 429) {
          setMessage(LIMIT_MESSAGE);
        } else {
          setMessage(data.message ?? "Reservation failed after checkout.");
        }
      } catch {
        setMessage("Unable to confirm reservation after checkout.");
      } finally {
        setIsLoading(false);
        router.replace(`/drop/${dropId}`, { scroll: false });
      }
    })();
  }, [dropId, onComplete, onSoldOut, router, searchParams]);

  if (!message && !isLoading) return null;

  const isSuccess = message === SUCCESS_MESSAGE;
  const isWarning =
    message === SOLD_OUT_MESSAGE || message === LIMIT_MESSAGE;

  return (
    <div
      className={`mb-6 rounded-lg border px-4 py-3 ${
        isSuccess
          ? "border-success/40 bg-success/10"
          : isWarning
            ? "border-warning/40 bg-warning/10"
            : "border-border bg-elevated"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="neutral">Stripe Test Mode</Badge>
        {isLoading && (
          <span className="text-sm text-muted-foreground">
            Confirming reservation...
          </span>
        )}
      </div>
      {message && (
        <p
          className={`mt-2 text-sm ${
            isSuccess
              ? "text-success"
              : isWarning
                ? "text-warning"
                : "text-muted-foreground"
          }`}
        >
          {message}
        </p>
      )}
      {orderId && (
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          Order {orderId}
        </p>
      )}
    </div>
  );
}
