import { Header } from "@/components/header";
import { CreateDropForm } from "@/components/create-drop-form";

export default function CreatePage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl flex-1 px-6 py-12">
        <div className="max-w-xl">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
            Create Drop
          </h1>
          <p className="mt-2 text-zinc-600">
            Configure a limited global drop. Inventory is enforced by Aurora DSQL
            reservation buckets — no overselling, no regional drift.
          </p>
        </div>
        <div className="mt-8">
          <CreateDropForm />
        </div>
      </main>
    </>
  );
}
