import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin, Palette } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getArtistProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About",
  description:
    "Artist statement, biography, exhibitions, and studio practice of contemporary artist Nibha Raj.",
  alternates: {
    canonical: "/about",
  },
};

export default async function AboutPage() {
  const profile = await getArtistProfile();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader artistName={profile.artistName} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-24 pt-14 lg:px-10">
        <div className="space-y-4 border-b border-border pb-10">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted">
            Artist Statement &amp; Practice
          </p>
          <h1 className="font-serif text-4xl font-medium leading-tight text-foreground sm:text-6xl">
            {profile.artistName}
          </h1>
          <div className="flex flex-wrap items-center gap-5 pt-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-accent" />
              {profile.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Palette className="h-4 w-4 text-accent" />
              {profile.commissionsOpen
                ? "Select commissions open"
                : "Commissions currently closed"}
            </span>
          </div>
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <blockquote className="border-l-2 border-accent pl-6 font-serif text-2xl italic leading-relaxed text-foreground sm:text-3xl">
              &ldquo;{profile.statement}&rdquo;
            </blockquote>

            <div className="space-y-4 pt-2 text-base leading-relaxed text-foreground/85">
              {profile.biography.split("\n").map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <div className="flex flex-wrap gap-4 pt-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-background transition-colors hover:bg-accent"
              >
                View Portfolio
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/inquire"
                className="inline-flex items-center rounded-full border border-border px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-foreground transition-colors hover:border-foreground"
              >
                Request a Commission
              </Link>
            </div>
          </div>

          <aside className="space-y-8 lg:col-span-5">
            <div className="rounded-2xl border border-border bg-surface/50 p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-medium text-foreground">
                Selected Exhibitions
              </h2>
              <ul className="mt-5 space-y-4 border-t border-border pt-5 text-sm text-foreground/85">
                {profile.exhibitions.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-border bg-surface-elevated p-6 sm:p-8">
              <h2 className="font-serif text-2xl font-medium text-foreground">
                Studio Contact
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-muted">
                    Email
                  </dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    <a
                      href={`mailto:${profile.contactEmail}`}
                      className="underline decoration-border underline-offset-4 transition-colors hover:decoration-accent"
                    >
                      {profile.contactEmail}
                    </a>
                  </dd>
                </div>
                {profile.instagramHandle && (
                  <div>
                    <dt className="text-xs uppercase tracking-[0.14em] text-muted">
                      Instagram
                    </dt>
                    <dd className="mt-0.5 font-medium text-foreground">
                      {profile.instagramHandle}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter profile={profile} />
    </div>
  );
}
