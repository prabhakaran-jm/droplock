import { Header } from "@/components/header";
import { CreateDropForm } from "@/components/create-drop-form";

export default function CreatePage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-border">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" />
          <div className="relative mx-auto max-w-6xl px-6 py-12">
            <div className="max-w-xl">
              <h1 className="text-balance text-4xl font-semibold tracking-tight text-foreground">
                Configure a scarcity event
              </h1>
              <p className="mt-3 text-pretty text-muted-foreground">
                Set the global inventory cap for a high-demand drop — ticket
                presales, game items, sneaker releases, or creator launches.
                Aurora DSQL enforces the cap across every concurrent
                reservation.
              </p>
            </div>
          </div>
        </section>
        <div className="mx-auto max-w-6xl px-6 py-10">
          <CreateDropForm />
        </div>
      </main>
    </>
  );
}
