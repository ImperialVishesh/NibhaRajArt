"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";

interface SiteHeaderProps {
  artistName?: string;
}

const NAV_ITEMS = [
  { href: "/", label: "Works" },
  { href: "/about", label: "About" },
  { href: "/inquire", label: "Inquire" },
];

export function SiteHeader({ artistName = "Nibha Raj" }: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
        <Link
          href="/"
          className="group flex flex-col leading-none"
          onClick={() => setMobileOpen(false)}
        >
          <span className="font-serif text-2xl font-medium tracking-[0.04em] text-foreground transition-colors group-hover:text-accent sm:text-[1.75rem]">
            {artistName}
          </span>
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.26em] text-muted">
            Fine Art Studio
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/paintings/")
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-xs font-medium uppercase tracking-[0.2em] transition-colors ${
                  active
                    ? "text-foreground underline decoration-accent decoration-2 underline-offset-8"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/studio"
            className="rounded-full border border-border bg-surface/60 px-4 py-1.5 text-xs font-medium uppercase tracking-[0.16em] text-foreground transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
          >
            Studio
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-foreground md:hidden"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-background px-6 py-5 md:hidden">
          <nav className="flex flex-col gap-4">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium uppercase tracking-[0.18em] text-foreground"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/studio"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex w-fit rounded-full border border-foreground px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-foreground"
            >
              Artist Studio
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
