import { NextResponse } from "next/server";
import {
  attemptReservation,
  DropNotFoundError,
} from "@/lib/reservation-engine";
import { purchaseOutcomeToResponse } from "@/lib/purchase-response";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function parseIdempotencyKey(request: Request): string | null | "invalid" {
  const value = request.headers.get("Idempotency-Key")?.trim();
  if (!value) return null;
  if (!UUID_REGEX.test(value)) return "invalid";
  return value;
}

function parseBuyerId(request: Request): string | null {
  const value = request.headers.get("X-Buyer-Id")?.trim();
  return value || null;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ dropId: string }> },
) {
  const { dropId } = await params;
  const idempotencyKey = parseIdempotencyKey(request);

  if (idempotencyKey === "invalid") {
    return NextResponse.json(
      { success: false, message: "Idempotency-Key must be a valid UUID" },
      { status: 400 },
    );
  }

  const buyerId = parseBuyerId(request);

  try {
    const outcome = await attemptReservation(dropId, {
      idempotencyKey,
      buyerId,
    });

    return purchaseOutcomeToResponse(outcome);
  } catch (error) {
    if (error instanceof DropNotFoundError) {
      return NextResponse.json(
        { success: false, message: error.message },
        { status: 404 },
      );
    }

    const message =
      error instanceof Error ? error.message : "Purchase failed";

    return NextResponse.json(
      { success: false, message },
      { status: 503 },
    );
  }
}
