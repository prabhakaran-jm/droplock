"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { attemptPurchase } from "@/lib/actions";
import { Button } from "@/components/ui/button";

export function PurchaseButton({ dropId }: { dropId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handlePurchase() {
    startTransition(async () => {
      const result = await attemptPurchase(dropId);
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <Button onClick={handlePurchase} disabled={isPending} className="w-full sm:w-auto">
        {isPending ? "Processing…" : "Buy Now"}
      </Button>
      {message && (
        <p
          className={`text-sm ${message.includes("confirmed") ? "text-emerald-600" : "text-amber-600"}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
