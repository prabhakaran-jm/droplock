export const BUYER_ID_STORAGE_KEY = "droplock-buyer-id";

export function getOrCreateBuyerId(): string {
  const existing = localStorage.getItem(BUYER_ID_STORAGE_KEY);
  if (existing) return existing;

  const buyerId = crypto.randomUUID();
  localStorage.setItem(BUYER_ID_STORAGE_KEY, buyerId);
  return buyerId;
}
