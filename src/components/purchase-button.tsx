"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

const SUCCESS_MESSAGE = "Purchase confirmed — inventory reserved globally";
const SOLD_OUT_MESSAGE = "Sold out — global inventory cap reached";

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

  const disabled = isLoading || isSoldOut;

  async function handlePurchase() {
    setIsLoading(true);
    setMessage(null);

    try {
      const response = await fetch(`/api/drops/${dropId}/purchase`, {
        method: "POST",
      });

      let data: { message?: string } = {};
      try {
        data = await response.json();
      } catch {
        // Response may have no JSON body.
      }

      if (response.status === 201) {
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

      setMessage(data.message ?? "Purchase failed. Please try again.");
    } catch {
      setMessage("Unable to complete reservation. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  const isSuccess = message === SUCCESS_MESSAGE;
  const isError =
    message !== null && message !== SUCCESS_MESSAGE && message !== SOLD_OUT_MESSAGE;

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
              ? "text-emerald-600"
              : isError
                ? "text-red-600"
                : "text-amber-600"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
