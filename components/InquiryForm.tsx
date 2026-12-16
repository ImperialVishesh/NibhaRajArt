"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";

interface InquiryFormProps {
  paintingId?: string;
  paintingTitle?: string;
  defaultSubject?: string;
  compact?: boolean;
}

export function InquiryForm({
  paintingId,
  paintingTitle,
  defaultSubject,
  compact = false,
}: InquiryFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState(
    defaultSubject ??
      (paintingTitle
        ? `Acquisition Inquiry: ${paintingTitle}`
        : "Commission or Portfolio Inquiry")
  );
  const [message, setMessage] = useState(
    paintingTitle
      ? `Hello Nibha,\n\nI would love to learn more about "${paintingTitle}", including framing and shipping options.`
      : ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          paintingId: paintingId ?? null,
          paintingTitle: paintingTitle ?? null,
          subject,
          message,
        }),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || "Unable to send inquiry right now.");
      }

      setSubmitted(true);
      setName("");
      setEmail("");
      setMessage("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong sending your note."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-emerald-950">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
          <div className="space-y-2">
            <h3 className="font-serif text-xl font-medium">
              Inquiry received
            </h3>
            <p className="text-sm leading-relaxed text-emerald-900/80">
              Thank you for reaching out. Nibha&apos;s studio will respond to your
              email shortly with provenance details and next steps.
            </p>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="pt-1 text-xs font-medium uppercase tracking-[0.16em] text-emerald-800 underline underline-offset-4"
            >
              Send another note
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className={`grid gap-4 ${compact ? "sm:grid-cols-2" : "md:grid-cols-2"}`}>
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
            Your Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aarav Mehta"
            className="w-full rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="collector@example.com"
            className="w-full rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
          Subject
        </label>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full rounded-xl border border-border bg-surface-elevated px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-accent"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-muted">
          Message
        </label>
        <textarea
          required
          rows={compact ? 4 : 5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Tell us about the artwork you are interested in, or share wall dimensions and palette notes for a bespoke commission..."
          className="w-full rounded-xl border border-border bg-surface-elevated px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-accent"
        />
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-background transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Sending...
          </>
        ) : (
          <>
            <Send className="h-3.5 w-3.5" />
            Send Inquiry
          </>
        )}
      </button>
    </form>
  );
}
