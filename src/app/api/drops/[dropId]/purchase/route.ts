import { NextResponse } from "next/server";
import {
  attemptReservation,
  DropNotFoundError,
} from "@/lib/reservation-engine";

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

    const success = outcome as Extract<
      typeof outcome,
      { soldOut: false }
    >;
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
