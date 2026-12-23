"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ArtistProfile } from "@/lib/types";

interface SiteFooterProps {
  profile: ArtistProfile;
}

export function SiteFooter({ profile }: SiteFooterProps) {
  const pathname = usePathname();
  return (
    <footer className="mt-auto border-t border-border bg-surface/50">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-12 lg:flex-row lg:items-end lg:justify-between lg:px-10">
        <div className="max-w-md space-y-3">
          <p className="font-serif text-2xl font-medium tracking-wide text-foreground">
            {profile.artistName}
          </p>
          <p className="text-sm leading-relaxed text-muted">
            {profile.tagline} &middot; {profile.location}
          </p>
          <p className="text-xs text-muted">
            All original artworks &copy; {new Date().getFullYear()}{" "}
            {profile.artistName}. All rights reserved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs uppercase tracking-[0.18em] text-muted">
          <Link
            href="/"
            onClick={() => {
              if (pathname === "/") {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
            className="transition-colors hover:text-foreground"
          >
            Works
          </Link>
          <Link href="/about" className="transition-colors hover:text-foreground">
            About
          </Link>
          <Link
            href="/inquire"
            className="transition-colors hover:text-foreground"
          >
            Inquire
          </Link>
          {profile.contactEmail && (
            <a
              href={`mailto:${profile.contactEmail}`}
              className="transition-colors hover:text-foreground"
            >
              {profile.contactEmail}
            </a>
          )}
          <Link
            href="/studio"
            className="text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-accent"
          >
            Artist Studio
          </Link>
        </div>
      </div>
    </footer>
  );
}
