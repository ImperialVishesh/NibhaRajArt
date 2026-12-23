"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, Camera, MessageSquare } from "lucide-react";
import { AVAILABILITY_META, formatPrice } from "@/lib/format";
import type { Painting } from "@/lib/types";
import { LiquidHeartButton } from "./LiquidHeartButton";

interface PhotographDetailsProps {
  painting: Painting;
  artistName?: string;
  showActions?: boolean;
  initialLiked?: boolean;
  liked?: boolean;
  likes?: number;
  onLikeChange?: (paintingId: string, liked: boolean, likes: number) => void;
  onInquireClick?: () => void;
}

export function PhotographDetails({
  painting,
  artistName = "Nibha Raj",
  showActions = true,
  initialLiked = false,
  liked,
  likes,
  onLikeChange,
  onInquireClick,
}: PhotographDetailsProps) {
  const availability = AVAILABILITY_META[painting.availability];
  const lastTrackedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!painting.id || lastTrackedIdRef.current === painting.id) return;
    lastTrackedIdRef.current = painting.id;

    const sessionViewedKey = `nra_viewed_${painting.id}`;
    try {
      if (window.sessionStorage.getItem(sessionViewedKey) === "1") {
        return;
      }
      window.sessionStorage.setItem(sessionViewedKey, "1");
    } catch {
      // sessionStorage may be unavailable; server-side sessionId deduplication still applies
    }

    void fetch("/api/track/artwork", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        paintingId: painting.id,
        slug: painting.slug,
        title: painting.title,
        medium: painting.medium,
        series: painting.series,
      }),
    }).catch(() => {
      // Silently ignore tracking failures so UX is never impacted
    });
  }, [painting.id, painting.slug, painting.title, painting.medium, painting.series]);

  return (
    <section className="bg-[#FAF8F5] text-foreground">
      <div className="mx-auto max-w-5xl px-6 py-16 lg:px-10 lg:py-20">
        <div className="grid gap-10 border-t border-border/80 pt-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-4">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-accent">
              <Camera className="h-3.5 w-3.5" />
              <span>Photography</span>
            </div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted">
              {painting.series} &middot; {painting.year}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 font-medium ${availability.badgeClass}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${availability.dotClass}`}
                />
                {availability.label}
              </span>
              <span className="font-medium text-foreground">
                {painting.availability === "sold"
                  ? "Private Collection"
                  : formatPrice(painting.price, painting.currency)}
              </span>
              <LiquidHeartButton
                paintingId={painting.id}
                initialLiked={initialLiked}
                initialLikes={painting.likes ?? 0}
                liked={liked}
                likes={likes}
                onChange={onLikeChange}
                size="sm"
              />
            </div>
            <p className="max-w-xs pt-2 text-xs leading-relaxed text-muted">
              Original photograph by {artistName}. Captured and curated as part
              of the {painting.series} series.
            </p>
          </div>

          <div className="space-y-6 lg:col-span-8">
            <p className="font-serif text-2xl leading-[1.35] text-foreground sm:text-4xl">
              {painting.description ||
                `"${painting.title}" (${painting.year}) — from the ${painting.series} photography series by ${artistName}.`}
            </p>

            {showActions && (
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={`/photographs/${painting.slug}`}
                  className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-background transition-colors hover:bg-accent"
                >
                  Open Photograph Page
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {onInquireClick ? (
                  <button
                    type="button"
                    onClick={onInquireClick}
                    className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-foreground transition-colors hover:border-foreground"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Inquire
                  </button>
                ) : (
                  <Link
                    href={`/photographs/${painting.slug}#inquire`}
                    className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-foreground transition-colors hover:border-foreground"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Inquire
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
