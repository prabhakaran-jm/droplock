import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { DEMO_DROP_ID } from "@/lib/constants";
import { dropRepository } from "@/lib/repositories";
import { getStripe, isStripeCheckoutEnabled } from "@/lib/stripe";

function parseBuyerId(request: Request): string {
  const value = request.headers.get("X-Buyer-Id")?.trim();
  return value || randomUUID();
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

  const drop = await dropRepository.findById(dropId);
  if (!drop) {
    return NextResponse.json(
      { success: false, message: "Drop not found" },
      { status: 404 },
    );
  }

  const buyerId = parseBuyerId(request);
  const idempotencyKey = randomUUID();
  const origin = new URL(request.url).origin;
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          product_data: {
            name: drop.name,
            description:
              "Test-mode checkout — use card 4242 4242 4242 4242. No real charge.",
          },
          unit_amount: Math.round(Number(drop.price) * 100),
        },
        quantity: 1,
      },
    ],
    metadata: {
      dropId,
      buyerId,
      idempotencyKey,
    },
    success_url: `${origin}/drop/${dropId}?stripe=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/drop/${dropId}?stripe=cancel`,
  });

  if (!session.url) {
    return NextResponse.json(
      { success: false, message: "Unable to start Stripe checkout" },
      { status: 503 },
    );
  }

  return NextResponse.json({
    success: true,
    url: session.url,
    buyerId,
  });
}
