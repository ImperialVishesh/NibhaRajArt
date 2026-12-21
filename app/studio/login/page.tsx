import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StudioLoginForm } from "@/components/StudioLoginForm";
import { getStudioAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Studio Sign In",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function StudioLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ error }, auth] = await Promise.all([searchParams, getStudioAuth()]);

  if (auth.authorized) {
    redirect("/studio");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-md space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Gallery
        </Link>

        <div className="rounded-3xl border border-border bg-surface-elevated p-8 shadow-[0_20px_50px_rgba(26,24,22,0.06)]">
          <div className="mb-6 space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted">
              Supabase Protected Workspace
            </p>
            <h1 className="font-serif text-3xl font-medium text-foreground">
              Artist Studio Sign In
            </h1>
            <p className="text-xs leading-relaxed text-muted">
              Upload new paintings to Vercel Blob, organize series in MongoDB,
              and reply to collector inquiries.
            </p>
          </div>

          <StudioLoginForm
            supabaseConfigured={isSupabaseConfigured()}
            initialError={error ?? null}
            signedInEmail={auth.user?.email ?? null}
          />
        </div>
      </div>
    </div>
  );
}
