"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getOrCreateBuyerId } from "@/lib/buyer-id";

interface StripeCheckoutButtonProps {
  dropId: string;
  price: number;
  disabled?: boolean;
}

export function StripeCheckoutButton({
  dropId,
  price,
  disabled = false,
}: StripeCheckoutButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    const buyerId = getOrCreateBuyerId();

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/drops/${dropId}/checkout`, {
        method: "POST",
        headers: {
          "X-Buyer-Id": buyerId,
        },
      });

      const data = (await response.json()) as {
        url?: string;
        message?: string;
      };

      if (!response.ok || !data.url) {
        setError(data.message ?? "Unable to start Stripe checkout.");
        return;
      }

      window.location.assign(data.url);
    } catch {
      setError("Unable to reach checkout. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        variant="secondary"
        onClick={handleCheckout}
        disabled={disabled || isLoading}
        className="w-full sm:w-auto"
      >
        {isLoading
          ? "Opening Stripe..."
          : `Reserve $${price.toFixed(0)} hoodie (Stripe Test)`}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
