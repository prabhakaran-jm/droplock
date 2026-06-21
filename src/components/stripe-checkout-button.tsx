"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const BUYER_ID_STORAGE_KEY = "droplock-buyer-id";

interface StripeCheckoutButtonProps {
  dropId: string;
  price: number;
  disabled?: boolean;
}

function getOrCreateBuyerId(): string {
  const existing = localStorage.getItem(BUYER_ID_STORAGE_KEY);
  if (existing) return existing;

  const buyerId = crypto.randomUUID();
  localStorage.setItem(BUYER_ID_STORAGE_KEY, buyerId);
  return buyerId;
}

export function StripeCheckoutButton({
  dropId,
  price,
  disabled = false,
}: StripeCheckoutButtonProps) {
  const [buyerId, setBuyerId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBuyerId(getOrCreateBuyerId());
  }, []);

  async function handleCheckout() {
    if (!buyerId) return;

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
        disabled={disabled || isLoading || !buyerId}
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
