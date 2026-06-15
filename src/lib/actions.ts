"use server";

import { revalidatePath } from "next/cache";
import {
  createDrop as createDropInStore,
  getDrop,
  remainingInventory,
  updateDrop,
} from "./store";
import type { Drop, PurchaseResult } from "./types";

function revalidateDropPaths(id: string) {
  revalidatePath(`/drop/${id}`);
  revalidatePath(`/drop/${id}/dashboard`);
}

export async function createDropAction(formData: FormData): Promise<{ id: string }> {
  const name = (formData.get("name") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const inventory = Number(formData.get("inventory"));
  const price = Number(formData.get("price"));

  if (!name || !description || !inventory || inventory < 1 || !price || price < 0) {
    throw new Error("Invalid drop configuration");
  }

  const drop = createDropInStore({ name, description, inventory, price });
  revalidateDropPaths(drop.id);
  return { id: drop.id };
}

export async function attemptPurchase(dropId: string): Promise<PurchaseResult> {
  const drop = getDrop(dropId);
  if (!drop) {
    return { success: false, message: "Drop not found", drop: drop as never };
  }

  if (drop.status !== "live") {
    return { success: false, message: "Drop is not live", drop };
  }

  const updated = updateDrop(dropId, (current) => {
    const metrics = { ...current.metrics };
    const remaining = remainingInventory(metrics);

    if (remaining <= 0) {
      metrics.failedAttempts += 1;
      return { ...current, metrics };
    }

    metrics.successfulPurchases += 1;
    metrics.reservationBucketUsed = Math.min(
      metrics.reservationBucketSize,
      metrics.reservationBucketUsed + 1,
    );

    if (metrics.successfulPurchases > metrics.configuredInventory) {
      metrics.oversoldUnits =
        metrics.successfulPurchases - metrics.configuredInventory;
    }

    return { ...current, metrics };
  });

  revalidateDropPaths(dropId);

  if (!updated) {
    return { success: false, message: "Drop not found", drop: drop as never };
  }

  const succeeded =
    updated.metrics.successfulPurchases > drop.metrics.successfulPurchases;

  return {
    success: succeeded,
    message: succeeded
      ? "Purchase confirmed — inventory reserved globally"
      : "Sold out — reservation rejected",
    drop: updated,
  };
}

export async function simulateBuyers(
  dropId: string,
  count: number = 25,
): Promise<{ results: PurchaseResult[]; drop: Drop | undefined }> {
  const results: PurchaseResult[] = [];
  for (let i = 0; i < count; i++) {
    results.push(await attemptPurchase(dropId));
  }
  const drop = getDrop(dropId);
  revalidateDropPaths(dropId);
  return { results, drop };
}
