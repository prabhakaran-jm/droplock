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
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-sm font-bold text-white">
            DL
          </span>
          <span className="text-lg font-semibold tracking-tight text-zinc-900">
            DropLock
          </span>
          <span className="hidden text-xs text-zinc-500 sm:inline">
            Global scarcity engine
          </span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-zinc-600 sm:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-zinc-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
