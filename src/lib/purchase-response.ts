import { NextResponse } from "next/server";
import type { PurchaseOutcome } from "@/lib/reservation-engine";

export function purchaseOutcomeToResponse(outcome: PurchaseOutcome): NextResponse {
  if ("limitReached" in outcome && outcome.limitReached) {
    return NextResponse.json(
      {
        success: false,
        message: "Purchase limit reached for this buyer",
        occRetries: outcome.occRetries,
      },
      { status: 429 },
    );
  }

  if ("soldOut" in outcome && outcome.soldOut) {
    return NextResponse.json(
      {
        success: false,
        message: "Sold out — reservation rejected at capacity",
        occRetries: outcome.occRetries,
      },
      { status: 409 },
    );
  }

  const success = outcome as Extract<typeof outcome, { soldOut: false }>;
  const status = success.idempotentReplay ? 200 : 201;

  return NextResponse.json(
    {
      success: true,
      idempotentReplay: success.idempotentReplay ?? false,
      message: "Purchase confirmed — inventory reserved globally",
      orderId: success.orderId,
      bucketId: success.bucketId,
      occRetries: success.occRetries,
    },
    { status },
  );
}
