import type { Metadata } from "next";
import { InquiryForm } from "@/components/InquiryForm";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getArtistProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Inquire & Commissions",
  description:
    "Inquire about available paintings, photography, or bespoke commissions from Nibha Raj's studio.",
  alternates: {
    canonical: "/inquire",
  },
};

export default async function InquirePage() {
  const profile = await getArtistProfile();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader artistName={profile.artistName} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-24 pt-14 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted">
              Acquisitions &amp; Commissions
            </p>
            <h1 className="font-serif text-4xl font-medium leading-tight text-foreground sm:text-5xl">
              Begin a conversation with the studio
            </h1>
            <p className="text-sm leading-relaxed text-muted">
              Whether you are looking to acquire an available painting, request
              high-resolution detail photographs, or commission a custom piece
              for your space, send a note below.
            </p>

            <div className="rounded-2xl border border-border bg-surface/50 p-6 text-sm">
              <p className="font-serif text-xl font-medium text-foreground">
                Commission Process
              </p>
              <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-muted">
                <li>Share your preferred dimensions, palette, and timeline.</li>
                <li>
                  Receive digital studies, material samples, and an estimate.
                </li>
                <li>
                  Progress updates from the easel before archival crating and
                  delivery.
                </li>
              </ol>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface-elevated p-6 shadow-xs sm:p-8 lg:col-span-7">
            <InquiryForm />
          </div>
        </div>
      </main>
      <SiteFooter profile={profile} />
    </div>
  );
}
