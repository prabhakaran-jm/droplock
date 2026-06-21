import { NextResponse } from "next/server";
import {
  attemptReservation,
  DropNotFoundError,
} from "@/lib/reservation-engine";
import { purchaseOutcomeToResponse } from "@/lib/purchase-response";
import { DEMO_DROP_ID } from "@/lib/constants";
import { getStripe, isStripeCheckoutEnabled } from "@/lib/stripe";

interface FulfillBody {
  sessionId?: string;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ dropId: string }> },
) {
  const { dropId } = await params;

  if (dropId !== DEMO_DROP_ID) {
    return NextResponse.json(
      { success: false, message: "Stripe checkout is demo-only" },
      { status: 403 },
    );
  }

  if (!isStripeCheckoutEnabled()) {
    return NextResponse.json(
      { success: false, message: "Stripe checkout is not enabled" },
      { status: 404 },
    );
  }

  let body: FulfillBody;
  try {
    body = (await request.json()) as FulfillBody;
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid JSON body" },
      { status: 400 },
    );
  }

  const sessionId = body.sessionId?.trim();
  if (!sessionId) {
    return NextResponse.json(
      { success: false, message: "sessionId is required" },
      { status: 400 },
    );
  }

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);

  if (session.metadata?.dropId !== dropId) {
    return NextResponse.json(
      { success: false, message: "Checkout session does not match this drop" },
      { status: 400 },
    );
  }

  if (session.payment_status !== "paid") {
    return NextResponse.json(
      { success: false, message: "Checkout payment is not complete" },
      { status: 402 },
    );
  }

  const idempotencyKey = session.metadata.idempotencyKey?.trim();
  const buyerId = session.metadata.buyerId?.trim();
  if (!idempotencyKey || !buyerId) {
    return NextResponse.json(
      { success: false, message: "Checkout session metadata is incomplete" },
      { status: 400 },
    );
  }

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
      error instanceof Error ? error.message : "Reservation failed";

    return NextResponse.json(
      { success: false, message },
      { status: 503 },
    );
  }
}
