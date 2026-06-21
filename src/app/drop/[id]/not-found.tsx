import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <h1 className="text-2xl font-semibold text-foreground">Drop not found</h1>
      <p className="mt-2 text-muted-foreground">
        This drop doesn&apos;t exist or has been removed.
      </p>
      <Link
        href="/"
        className="mt-6 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        ← Back to home
      </Link>
    </main>
  );
}
