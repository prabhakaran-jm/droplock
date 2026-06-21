import Stripe from "stripe";

/** Demo-only Stripe Checkout — off unless explicitly enabled with a test secret key. */
export function isStripeCheckoutEnabled(): boolean {
  return (
    process.env.STRIPE_CHECKOUT_ENABLED === "true" &&
    Boolean(process.env.STRIPE_SECRET_KEY?.trim())
  );
}

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }

  if (!stripeClient) {
    stripeClient = new Stripe(secretKey);
  }

  return stripeClient;
}
