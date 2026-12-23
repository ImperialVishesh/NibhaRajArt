import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Database, HardDriveUpload, Shield } from "lucide-react";
import { StudioDashboard } from "@/components/StudioDashboard";
import { getStudioAuth } from "@/lib/auth";
import { getBackendStatus } from "@/lib/env";
import { listInquiries } from "@/lib/inquiries";
import { listPaintings } from "@/lib/paintings";
import { getArtistProfile } from "@/lib/profile";
import {
  getMonthlyDailyCategoryViews,
  getMonthlyVisitors,
  getNewVisitors7dCount,
  getTotalVisitorsCount,
} from "@/lib/visitors";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artist Studio",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  const [resolvedParams, backendStatus] = await Promise.all([
    searchParams,
    Promise.resolve(getBackendStatus()),
  ]);

  if (!backendStatus.supabaseConfigured) {
    return (
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Gallery
        </Link>

        <div className="rounded-3xl border border-border bg-surface-elevated p-8 shadow-sm sm:p-10">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-accent">
            Initial Setup Required
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium text-foreground">
            Connect Your Three-Service Stack
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Copy <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs">.env.example</code> to{" "}
            <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs">.env.local</code> and fill in the keys below, then restart{" "}
            <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-xs">npm run dev</code>.
          </p>

          <div className="mt-8 space-y-4">
            <div className="flex items-start gap-4 rounded-2xl border border-border bg-surface/50 p-4">
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div className="text-xs">
                <p className="font-semibold text-foreground">
                  1. Supabase (Studio Auth &amp; Session Backend)
                </p>
                <p className="mt-1 text-muted">
                  Set <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
                  <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and optionally{" "}
                  <code className="font-mono">ADMIN_EMAILS</code>.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-2xl border border-border bg-surface/50 p-4">
              <Database className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div className="text-xs">
                <p className="font-semibold text-foreground">
                  2. MongoDB (Paintings, Bio &amp; Collector Inquiries)
                </p>
                <p className="mt-1 text-muted">
                  Set <code className="font-mono">MONGODB_URI</code> and{" "}
                  <code className="font-mono">MONGODB_DB_NAME</code>.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-2xl border border-border bg-surface/50 p-4">
              <HardDriveUpload className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
              <div className="text-xs">
                <p className="font-semibold text-foreground">
                  3. Vercel Blob (High-Res Painting Image Storage)
                </p>
                <p className="mt-1 text-muted">
                  Set <code className="font-mono">BLOB_READ_WRITE_TOKEN</code>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const auth = await getStudioAuth();
  if (!auth.authorized || !auth.user) {
    redirect(
      auth.reason === "forbidden"
        ? "/studio/login?error=unauthorized"
        : "/studio/login"
    );
  }

  const [
    { paintings, usingSampleData },
    inquiries,
    profile,
    newVisitors7d,
    totalVisitors,
    monthlyVisitors,
    categoryViews,
  ] = await Promise.all([
    listPaintings({ includeUnpublished: true }),
    listInquiries().catch(() => []),
    getArtistProfile(),
    getNewVisitors7dCount().catch(() => 0),
    getTotalVisitorsCount().catch(() => 0),
    getMonthlyVisitors().catch(() => []),
    getMonthlyDailyCategoryViews().catch(() => []),
  ]);

  return (
    <StudioDashboard
      initialPaintings={paintings}
      initialInquiries={inquiries}
      initialProfile={profile}
      backendStatus={backendStatus}
      userEmail={auth.user.email ?? "Artist"}
      usingSampleData={usingSampleData}
      newVisitors7d={newVisitors7d}
      totalVisitors={totalVisitors}
      monthlyVisitors={monthlyVisitors}
      categoryViews={categoryViews}
      initialOpenNew={resolvedParams.action === "new"}
    />
  );
}
