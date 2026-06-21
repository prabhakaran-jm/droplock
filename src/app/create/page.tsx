import { Header } from "@/components/header";
import { CreateDropForm } from "@/components/create-drop-form";

export default function CreatePage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl flex-1 px-6 py-12">
        <div className="max-w-xl">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
            Configure a scarcity event
          </h1>
          <p className="mt-2 text-zinc-600">
            Set the global inventory cap for a high-demand drop — ticket
            presales, game items, sneaker releases, or creator launches. Aurora
            DSQL enforces the cap across every concurrent reservation.
          </p>
        </div>
        <div className="mt-8">
          <CreateDropForm />
        </div>
      </main>
    </>
  );
}
