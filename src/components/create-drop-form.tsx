"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createDropAction } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const NAME_EXAMPLES = [
  "Founder Badge Mint",
  "Final Boss Sword Drop",
  "World Tour Presale",
  "Limited Creator Hoodie",
] as const;

export function CreateDropForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);

    try {
      const formData = new FormData(e.currentTarget);
      const { id } = await createDropAction(formData);
      router.push(`/drop/${id}`);
    } catch {
      setError("Could not create drop. Check your inputs and try again.");
      setPending(false);
    }
  }

  return (
    <Card className="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-zinc-700">
            Drop name
          </label>
          <input
            id="name"
            name="name"
            required
            placeholder={NAME_EXAMPLES[0]}
            className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
          <p className="mt-1.5 text-xs text-zinc-500">
            e.g. {NAME_EXAMPLES.join(", ")}
          </p>
        </div>

        <div>
          <label
            htmlFor="description"
            className="block text-sm font-medium text-zinc-700"
          >
            Description
          </label>
          <textarea
            id="description"
            name="description"
            required
            rows={3}
            placeholder="Global scarcity event — one cap worldwide, enforced by Aurora DSQL"
            className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="inventory"
              className="block text-sm font-medium text-zinc-700"
            >
              Global inventory cap
            </label>
            <input
              id="inventory"
              name="inventory"
              type="number"
              min={1}
              required
              defaultValue={100}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
            <p className="mt-1 text-xs text-zinc-500">
              Maximum successful reservations worldwide
            </p>
          </div>
          <div>
            <label
              htmlFor="price"
              className="block text-sm font-medium text-zinc-700"
            >
              Price (USD)
            </label>
            <input
              id="price"
              name="price"
              type="number"
              min={0}
              step="0.01"
              required
              defaultValue={49.99}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="purchaseLimit"
            className="block text-sm font-medium text-zinc-700"
          >
            Per-buyer limit
          </label>
          <input
            id="purchaseLimit"
            name="purchaseLimit"
            type="number"
            min={1}
            required
            defaultValue={1}
            className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
          <p className="mt-1 text-xs text-zinc-500">
            Max reservations per buyer for this drop
          </p>
        </div>

        {error && (
          <p className="text-sm text-red-600">{error}</p>
        )}

        <Button type="submit" disabled={pending} className="w-full sm:w-auto">
          {pending ? "Creating…" : "Launch Drop"}
        </Button>
      </form>
    </Card>
  );
}
