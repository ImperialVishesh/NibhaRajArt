"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, Mail } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface StudioLoginFormProps {
  supabaseConfigured: boolean;
  initialError?: string | null;
  signedInEmail?: string | null;
}

export function StudioLoginForm({
  supabaseConfigured,
  initialError,
  signedInEmail,
}: StudioLoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup" | "magic">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError === "unauthorized"
      ? `The account ${signedInEmail ?? ""} is not in ADMIN_EMAILS.`
      : initialError === "auth_callback"
        ? "Could not verify the magic link. Please try signing in again."
        : null
  );
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSignOutCurrent() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setError(null);
    router.refresh();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase environment variables are missing.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "magic") {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (otpError) throw otpError;
        setNotice("Check your email for the Supabase sign-in link.");
      } else if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          router.push("/studio");
          router.refresh();
        } else {
          setNotice(
            "Studio account created. Please confirm your email (or sign in if confirmation is disabled in Supabase)."
          );
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
        router.push("/studio");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication failed."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!supabaseConfigured) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 text-sm text-amber-950">
        <h2 className="font-serif text-2xl font-medium">
          Connect Supabase Auth to Unlock Studio
        </h2>
        <p className="mt-2 leading-relaxed text-amber-900/85">
          Add <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in{" "}
          <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env.local</code>, then restart the dev server.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex rounded-full border border-border bg-surface/50 p-1 text-xs">
        <button
          type="button"
          onClick={() => {
            setMode("signin");
            setError(null);
            setNotice(null);
          }}
          className={`flex-1 rounded-full py-2 font-medium transition-colors ${
            mode === "signin"
              ? "bg-foreground text-background"
              : "text-muted hover:text-foreground"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("magic");
            setError(null);
            setNotice(null);
          }}
          className={`flex-1 rounded-full py-2 font-medium transition-colors ${
            mode === "magic"
              ? "bg-foreground text-background"
              : "text-muted hover:text-foreground"
          }`}
        >
          Magic Link
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup");
            setError(null);
            setNotice(null);
          }}
          className={`flex-1 rounded-full py-2 font-medium transition-colors ${
            mode === "signup"
              ? "bg-foreground text-background"
              : "text-muted hover:text-foreground"
          }`}
        >
          Create Account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
            Studio Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="artist@example.com"
              className="w-full rounded-xl border border-border bg-surface-elevated py-2.5 pl-10 pr-4 text-sm text-foreground outline-none transition-colors focus:border-accent"
            />
          </div>
        </div>

        {mode !== "magic" && (
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-border bg-surface-elevated py-2.5 pl-10 pr-4 text-sm text-foreground outline-none transition-colors focus:border-accent"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            <p>{error}</p>
            {signedInEmail && (
              <button
                type="button"
                onClick={handleSignOutCurrent}
                className="font-medium underline underline-offset-4"
              >
                Sign out of {signedInEmail}
              </button>
            )}
          </div>
        )}

        {notice && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-background transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {mode === "signin"
            ? "Enter Artist Studio"
            : mode === "magic"
              ? "Send Sign-In Link"
              : "Create Studio Account"}
        </button>
      </form>
    </div>
  );
}
