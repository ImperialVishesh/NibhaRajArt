"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";

interface SiteHeaderProps {
  artistName?: string;
  seriesList?: string[];
  previewImages?: { title: string; imageUrl: string; slug: string }[];
}

const SECTION_TABS = [
  { id: "new-arrival", label: "New Arrival", href: "/?sort=newest#catalogue" },
  { id: "paintings", label: "Paintings", href: "/#catalogue" },
  { id: "drawings", label: "Drawings", href: "/?medium=drawings#catalogue" },
  { id: "photography", label: "Photography", href: "/?medium=photography#catalogue" },
  { id: "commissions", label: "Commissions", href: "/inquire", accent: true },
  { id: "about", label: "About", href: "/about" },
];

export function SiteHeader({ artistName = "Nibha Raj" }: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header
      id="site-header"
      className="sticky top-0 z-[60] border-b border-border/80 bg-background/95 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-6 py-4 lg:px-10">
        <Link
          href="/"
          className="group flex shrink-0 flex-col leading-none"
          onClick={() => setMobileOpen(false)}
        >
          <span className="font-serif text-2xl font-medium tracking-[0.04em] text-foreground transition-colors group-hover:text-accent sm:text-[1.75rem]">
            {artistName}
          </span>
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.26em] text-muted">
            Fine Art Studio
          </span>
        </Link>

        <nav
          aria-label="Portfolio sections"
          className="hidden items-center gap-6 md:flex lg:gap-7"
        >
          {SECTION_TABS.map((tab) => {
            const active =
              (tab.id === "about" && pathname.startsWith("/about")) ||
              (tab.id === "commissions" && pathname.startsWith("/inquire"));

            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={`text-xs font-medium uppercase tracking-[0.16em] transition-colors ${
                  tab.accent
                    ? "text-accent hover:text-accent-dark"
                    : active
                      ? "text-foreground underline decoration-accent decoration-2 underline-offset-8"
                      : "text-muted hover:text-foreground"
                }`}
              >
                {tab.label}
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
            {SECTION_TABS.map((tab) => (
              <Link
                key={tab.id}
                href={tab.href}
                onClick={() => setMobileOpen(false)}
                className={`text-sm font-medium uppercase tracking-[0.16em] ${
                  tab.accent ? "text-accent" : "text-foreground"
                }`}
              >
                {tab.label}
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
