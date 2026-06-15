"use server";

import { revalidatePath } from "next/cache";
import {
  applyBurstSimulation,
  applyPurchaseAttempt,
  createDrop as createDropInStore,
  getDrop,
  updateDrop,
} from "./store";
import type { Drop, PurchaseResult, SimulationResult } from "./types";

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

  const priorPurchases = drop.metrics.successfulPurchases;
  const updated = updateDrop(dropId, (current) => {
    const { metrics } = applyPurchaseAttempt(current.metrics);
    return { ...current, metrics };
  });

  revalidateDropPaths(dropId);

  if (!updated) {
    return { success: false, message: "Drop not found", drop: drop as never };
  }

  const succeeded = updated.metrics.successfulPurchases > priorPurchases;

  return {
    success: succeeded,
    message: succeeded
      ? "Purchase confirmed — inventory reserved globally"
      : "Sold out — reservation rejected at capacity",
    drop: updated,
  };
}

export async function simulateBuyers(
  dropId: string,
  count: number,
): Promise<SimulationResult> {
  const drop = getDrop(dropId);
  if (!drop) {
    throw new Error("Drop not found");
  }

  const priorPurchases = drop.metrics.successfulPurchases;

  const updated = updateDrop(dropId, (current) => ({
    ...current,
    metrics: applyBurstSimulation(current.metrics, count),
  }));

  revalidateDropPaths(dropId);

  const finalDrop = updated ?? drop;
  const succeeded = finalDrop.metrics.successfulPurchases - priorPurchases;
  const rejected = count - succeeded;

  return {
    attempted: count,
    succeeded,
    rejected,
    drop: finalDrop,
  };
}
