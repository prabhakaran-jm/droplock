"use server";

import { revalidatePath } from "next/cache";
import { dropRepository } from "./repositories";

function revalidateDropPaths(id: string) {
  revalidatePath(`/drop/${id}`);
  revalidatePath(`/drop/${id}/dashboard`);
}

export async function createDropAction(formData: FormData): Promise<{ id: string }> {
  const name = (formData.get("name") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const inventory = Number(formData.get("inventory"));
  const price = Number(formData.get("price"));
  const purchaseLimit = Number(formData.get("purchaseLimit"));

  if (
    !name ||
    !description ||
    !inventory ||
    inventory < 1 ||
    !price ||
    price < 0 ||
    !purchaseLimit ||
    purchaseLimit < 1 ||
    !Number.isInteger(purchaseLimit)
  ) {
    throw new Error("Invalid drop configuration");
  }

  const drop = await dropRepository.createWithBuckets({
    name,
    description,
    price,
    totalInventory: inventory,
    purchaseLimitPerBuyer: purchaseLimit,
  });

  revalidateDropPaths(drop.id);
  return { id: drop.id };
}
