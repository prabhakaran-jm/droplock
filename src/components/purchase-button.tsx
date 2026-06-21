"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { getOrCreateBuyerId } from "@/lib/buyer-id";

const SUCCESS_MESSAGE = "Purchase confirmed — inventory reserved globally";
const SOLD_OUT_MESSAGE = "Sold out — global inventory cap reached";
const LIMIT_MESSAGE = "Purchase limit reached — one per buyer for this drop";

interface PurchaseButtonProps {
  dropId: string;
  soldOut?: boolean;
  onSuccess?: () => void | Promise<void>;
  onSoldOut?: () => void;
}

export function PurchaseButton({
  dropId,
  soldOut = false,
  onSuccess,
  onSoldOut,
}: PurchaseButtonProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSoldOut, setIsSoldOut] = useState(soldOut);
  const [isLimitReached, setIsLimitReached] = useState(false);
  const idempotencyKeyRef = useRef<string | null>(null);

  const disabled = isLoading || isSoldOut || isLimitReached;

  async function handlePurchase() {
    const buyerId = getOrCreateBuyerId();

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = crypto.randomUUID();
    }

    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch(`/api/drops/${dropId}/purchase`, {
        method: "POST",
        headers: {
          "Idempotency-Key": idempotencyKeyRef.current,
          "X-Buyer-Id": buyerId,
        },
      });

      let data: { message?: string } = {};
      try {
        data = await response.json();
      } catch {
        // Response may have no JSON body.
      }

      if (response.status === 201 || response.status === 200) {
        setMessage(SUCCESS_MESSAGE);
        await onSuccess?.();
        return;
      }

      if (response.status === 409) {
        setIsSoldOut(true);
        setMessage(SOLD_OUT_MESSAGE);
        onSoldOut?.();
        return;
      }

      if (response.status === 429) {
        setIsLimitReached(true);
        setMessage(LIMIT_MESSAGE);
        return;
      }

      setMessage(data.message ?? "Purchase failed. Please try again.");
    } catch {
      setMessage("Unable to complete reservation. Please try again.");
    } finally {
      idempotencyKeyRef.current = null;
      setIsLoading(false);
    }
  }

  const isSuccess = message === SUCCESS_MESSAGE;
  const isError =
    message !== null &&
    message !== SUCCESS_MESSAGE &&
    message !== SOLD_OUT_MESSAGE &&
    message !== LIMIT_MESSAGE;

  return (
    <div className="space-y-3">
      <Button
        onClick={handlePurchase}
        disabled={disabled}
        className="w-full sm:w-auto"
      >
        {isLoading ? "Reserving..." : "Buy Now"}
      </Button>
      {message && (
        <p
          className={`text-sm ${
            isSuccess
              ? "text-success"
              : isError
                ? "text-destructive"
                : "text-warning"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
