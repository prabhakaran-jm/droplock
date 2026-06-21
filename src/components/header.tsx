import Link from "next/link";
import { DEMO_DROP_ID } from "@/lib/constants";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/create", label: "Create Drop" },
  { href: `/drop/${DEMO_DROP_ID}`, label: "Live Drop" },
  { href: `/drop/${DEMO_DROP_ID}/dashboard`, label: "Dashboard" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-[0_0_16px_-2px_rgba(52,211,153,0.6)]">
            DL
          </span>
          <span className="text-lg font-semibold tracking-tight text-foreground">
            DropLock
          </span>
          <span className="hidden text-xs text-muted-foreground sm:inline">
            Global scarcity engine
          </span>
        </Link>
        <nav className="hidden items-center gap-1 text-sm font-medium sm:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
