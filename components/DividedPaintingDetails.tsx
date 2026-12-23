"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, MessageSquare } from "lucide-react";
import { isPhotographyArtwork } from "@/lib/categories";
import {
  AVAILABILITY_META,
  formatDimensions,
  formatPrice,
} from "@/lib/format";
import type { Painting } from "@/lib/types";
import { LiquidHeartButton } from "./LiquidHeartButton";

interface DividedPaintingDetailsProps {
  painting: Painting;
  artistName?: string;
  showActions?: boolean;
  initialLiked?: boolean;
  liked?: boolean;
  likes?: number;
  onLikeChange?: (paintingId: string, liked: boolean, likes: number) => void;
  onInquireClick?: () => void;
}

function RevealBlock({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function DividedPaintingDetails({
  painting,
  artistName = "Nibha Raj",
  showActions = true,
  initialLiked = false,
  liked,
  likes,
  onLikeChange,
  onInquireClick,
}: DividedPaintingDetailsProps) {
  const isPhoto = isPhotographyArtwork(painting);
  const availability = AVAILABILITY_META[painting.availability];
  const initialWatermark = (artistName.trim()[0] || "N").toUpperCase();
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
    <section className="relative overflow-hidden bg-[#F5F2ED] text-foreground">
      {/* Subtle oversized editorial watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 bottom-6 select-none font-serif text-[26rem] leading-none text-white/60 sm:text-[34rem]"
      >
        {initialWatermark}
      </div>

      {/* Upper Divided Multi-Piece Composition */}
      <div className="relative mx-auto max-w-6xl px-6 pb-14 pt-12 lg:px-10 lg:pt-16">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Piece 1: Large Left Focal Study */}
          <RevealBlock className="lg:col-span-7">
            <div className="group relative aspect-[4/4.6] w-full overflow-hidden bg-[#E7E1D7] shadow-[0_24px_60px_rgba(26,24,22,0.08)]">
              <Image
                src={painting.imageUrl}
                alt={`${painting.title} — primary composition detail`}
                fill
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover object-[35%_28%] scale-[1.22] transition-transform duration-1000 ease-out group-hover:scale-[1.3]"
              />
            </div>
          </RevealBlock>

          {/* Right Column: Piece 2 Macro Detail + Technical Caption */}
          <div className="flex flex-col justify-between gap-14 lg:col-span-5 lg:pt-6">
            <RevealBlock className="mx-auto w-52 delay-150 sm:w-60 lg:mx-0">
              <div className="group relative aspect-square w-full overflow-hidden bg-[#E7E1D7] shadow-[0_18px_45px_rgba(26,24,22,0.08)]">
                <Image
                  src={painting.imageUrl}
                  alt={`${painting.title} — upper texture detail`}
                  fill
                  sizes="260px"
                  className="object-cover object-[18%_20%] scale-[1.95] transition-transform duration-1000 ease-out group-hover:scale-[2.15]"
                />
              </div>
              <p className="mt-2.5 text-[10px] font-medium uppercase tracking-[0.2em] text-muted">
                {isPhoto
                  ? "Detail Study I · Light & Grain"
                  : "Detail Study I · Surface & Line"}
              </p>
            </RevealBlock>

            <div className="space-y-3 border-l border-border/80 pl-5 lg:mt-20">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted">
                {painting.series} &middot; {painting.year}
              </p>
              <p className="text-sm leading-relaxed text-foreground/90">
                {painting.medium}.
                {!isPhoto && (
                  <>
                    <br />
                    {formatDimensions(painting.dimensions)}.
                  </>
                )}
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
            </div>
          </div>
        </div>

        {/* Piece 3: Floating Overlapping Center Fragment */}
        <RevealBlock className="relative z-10 mx-auto -mt-10 w-full max-w-sm delay-100 sm:-mt-20 sm:ml-[22%] sm:max-w-md">
          <div className="group relative aspect-[4/2.9] w-full overflow-hidden bg-[#E7E1D7] shadow-[0_30px_70px_rgba(26,24,22,0.16)] ring-4 ring-[#F5F2ED]">
            <Image
              src={painting.imageUrl}
              alt={`${painting.title} — lower composition detail`}
              fill
              sizes="(max-width: 640px) 90vw, 440px"
              className="object-cover object-[66%_74%] scale-[1.72] transition-transform duration-1000 ease-out group-hover:scale-[1.88]"
            />
          </div>
          <p className="mt-2 text-right text-[10px] font-medium uppercase tracking-[0.2em] text-muted">
            {isPhoto
              ? "Detail Study II · Frame & Texture"
              : "Detail Study II · Brushwork Fragment"}
          </p>
        </RevealBlock>

        {/* Editorial Narrative & Curatorial Note */}
        <RevealBlock className="mt-16">
          <div className="grid gap-8 border-t border-border/70 pt-10 lg:grid-cols-12 lg:items-start">
            <div className="space-y-3 lg:col-span-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
                Curatorial Note
              </p>
              <p className="max-w-xs text-xs leading-relaxed text-muted">
                {isPhoto
                  ? `Original photograph by ${artistName}. Each detail panel above isolates a section of the frame to reveal light, tone, and composition.`
                  : `Signed original by ${artistName}. Each detail panel above isolates a section of the full canvas to reveal pigment layering and surface rhythm.`}
              </p>
            </div>

            <div className="space-y-6 lg:col-span-8">
              <p className="font-serif text-2xl leading-[1.32] text-foreground sm:text-4xl">
                {painting.description ||
                  `"${painting.title}" (${painting.year}) explores texture, light, and spatial stillness through ${painting.medium.toLowerCase()}.`}
              </p>

              {showActions && (
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href={`/paintings/${painting.slug}`}
                    className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-background transition-colors hover:bg-accent"
                  >
                    Open Full Artwork Page
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  {onInquireClick ? (
                    <button
                      type="button"
                      onClick={onInquireClick}
                      className="inline-flex items-center gap-2 rounded-full border border-foreground/30 bg-background/80 px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-foreground transition-colors hover:border-foreground"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Inquire About This Piece
                    </button>
                  ) : (
                    <Link
                      href={`/paintings/${painting.slug}#inquire`}
                      className="inline-flex items-center gap-2 rounded-full border border-foreground/30 bg-background/80 px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-foreground transition-colors hover:border-foreground"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Inquire About This Piece
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
