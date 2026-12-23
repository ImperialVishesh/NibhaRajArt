"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { AVAILABILITY_META, formatPrice } from "@/lib/format";
import type { Painting } from "@/lib/types";
import { LiquidHeartButton } from "./LiquidHeartButton";

interface DslrPhotoViewerProps {
  painting: Painting;
  prevSlug: string | null;
  nextSlug: string | null;
  initialLiked: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.25;

export function DslrPhotoViewer({
  painting,
  prevSlug,
  nextSlug,
  initialLiked,
}: DslrPhotoViewerProps) {
  const router = useRouter();
  const [zoom, setZoom] = useState(1);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);
  const availability = AVAILABILITY_META[painting.availability];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1 || e.pointerType === "touch") return;
    const el = viewportRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const el = viewportRef.current;
    if (!drag?.active || !el) return;
    el.scrollLeft = drag.scrollLeft - (e.clientX - drag.startX);
    el.scrollTop = drag.scrollTop - (e.clientY - drag.startY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current?.active) return;
    dragStateRef.current = null;
    viewportRef.current?.releasePointerCapture(e.pointerId);
  };

  const zoomIn = () => {
    const prevZoom = zoom;
    const nextZoom = Math.min(
      MAX_ZOOM,
      Number((prevZoom + ZOOM_STEP).toFixed(2))
    );
    setZoom(nextZoom);

    if (prevZoom === MIN_ZOOM && nextZoom > MIN_ZOOM) {
      requestAnimationFrame(() => {
        const el = viewportRef.current;
        if (!el) return;
        el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
        el.scrollTop = Math.max(0, (el.scrollHeight - el.clientHeight) / 2);
      });
    }
  };
  const zoomOut = () =>
    setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))));

  const goPrev = () => {
    if (prevSlug) router.push(`/photographs/${prevSlug}`);
  };
  const goNext = () => {
    if (nextSlug) router.push(`/photographs/${nextSlug}`);
  };

  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-[#D8D0C2] bg-gradient-to-b from-[#F5F1E8] via-[#ECE6DA] to-[#E3DCCE] p-3 text-foreground shadow-[0_24px_60px_rgba(26,24,22,0.08)] sm:rounded-[2.25rem] sm:p-4 lg:p-5">
      {/* Top camera viewfinder & mode bar */}
      <div className="mb-2.5 flex items-center justify-between px-2 font-mono text-[10px] uppercase tracking-[0.22em] text-muted">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-emerald-600 shadow-[0_0_6px_rgba(5,150,105,0.5)]" />
          <span>DSLR-VIEW &middot; PLAYBACK</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              document
                .getElementById("photograph-details")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="rounded-full border border-[#CFC6B6] bg-surface-elevated px-3 py-0.5 text-foreground/80 transition-colors hover:border-foreground hover:text-foreground"
          >
            INFO
          </button>
        </div>
      </div>

      <div className="flex items-stretch gap-3 sm:gap-5">
        {/* Recessed LCD Screen (warm espresso-slate glass) */}
        <div className="relative flex-1 overflow-hidden rounded-2xl border-2 border-[#C8BFB0] bg-[#24201D] p-2.5 shadow-[inset_0_2px_14px_rgba(0,0,0,0.45)] ring-1 ring-white/50 sm:p-4">
          {/* Top LCD HUD Overlay */}
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 font-mono text-[10px] tracking-[0.16em] text-stone-200 sm:text-[11px]">
            <div className="flex items-center gap-2.5">
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-emerald-300">
                &#9654; PLAY
              </span>
              <span className="text-stone-200">{painting.title}</span>
              {zoom > 1 && (
                <span className="rounded bg-amber-300/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                  {zoom.toFixed(2).replace(/\.00$/, "")}x ZOOM
                </span>
              )}
            </div>
            <span className="text-[10px] text-stone-400">
              {painting.series} &middot; {painting.year}
            </span>
          </div>

          {/* Photograph Canvas with Viewfinder Corner Brackets (no center square) */}
          <div className="relative mx-auto max-w-4xl">
            <div
              ref={viewportRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`relative mx-auto w-full rounded-md bg-[#1A1715] ${
                zoom > 1
                  ? "cursor-grab overflow-auto active:cursor-grabbing"
                  : "overflow-hidden"
              }`}
              style={{
                aspectRatio: `${painting.imageWidth} / ${painting.imageHeight}`,
                maxHeight: "min(52vh, 520px)",
              }}
            >
              <div
                className="relative"
                style={{
                  width: `${zoom * 100}%`,
                  height: `${zoom * 100}%`,
                }}
              >
                <Image
                  src={painting.imageUrl}
                  alt={painting.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 896px"
                  className="object-contain"
                />
              </div>
            </div>

            {/* Subtle DSLR AF Viewfinder Corner Brackets pinned to frame */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3 h-5 w-5 border-l-2 border-t-2 border-white/35"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3 h-5 w-5 border-r-2 border-t-2 border-white/35"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-white/35"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-white/35"
            />
          </div>

          {/* Bottom LCD Bar: Real Artwork Status & Navigation Hint */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 font-mono text-[10px] tracking-[0.14em] text-stone-300 sm:text-[11px]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-amber-200">{availability.label}</span>
              <span>&middot;</span>
              <span>
                {painting.availability === "sold"
                  ? "Private Collection"
                  : formatPrice(painting.price, painting.currency)}
              </span>
            </div>
            <span className="hidden text-[10px] text-stone-400 sm:inline">
              + / &minus; ZOOM &middot; &#9664; / &#9654; BROWSE
            </span>
          </div>
        </div>

        {/* Right Interactive D-Pad (desktop) */}
        <div className="hidden flex-col items-center justify-center py-6 lg:flex">

          {/* Interactive Tactile D-Pad (+ Zoom In, - Zoom Out, ◀/▶ Next/Prev Photo, static SET center) */}
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#CFC6B6] bg-[#FAF8F5] shadow-xs">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#CFC6B6] bg-surface font-mono text-[9px] font-semibold text-foreground/75">
              SET
            </span>

            <button
              type="button"
              onClick={zoomIn}
              disabled={zoom >= MAX_ZOOM}
              title="Zoom in"
              aria-label="Zoom in"
              className="absolute top-1.5 flex h-6 w-6 items-center justify-center rounded-full font-mono text-sm font-bold text-foreground/80 transition-colors hover:bg-black/5 disabled:opacity-35"
            >
              +
            </button>

            <button
              type="button"
              onClick={zoomOut}
              disabled={zoom <= MIN_ZOOM}
              title="Zoom out"
              aria-label="Zoom out"
              className="absolute bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full font-mono text-sm font-bold text-foreground/80 transition-colors hover:bg-black/5 disabled:opacity-35"
            >
              &minus;
            </button>

            <button
              type="button"
              onClick={goPrev}
              disabled={!prevSlug}
              title="Previous photograph"
              aria-label="Previous photograph"
              className="absolute left-1.5 flex h-6 w-6 items-center justify-center rounded-full text-[11px] text-foreground/80 transition-colors hover:bg-black/5 disabled:opacity-30"
            >
              &#9664;
            </button>

            <button
              type="button"
              onClick={goNext}
              disabled={!nextSlug}
              title="Next photograph"
              aria-label="Next photograph"
              className="absolute right-1.5 flex h-6 w-6 items-center justify-center rounded-full text-[11px] text-foreground/80 transition-colors hover:bg-black/5 disabled:opacity-30"
            >
              &#9654;
            </button>
          </div>
        </div>
      </div>

      {/* Compact Mobile/Tablet Controls */}
      <div className="mt-3 flex items-center justify-center gap-2 lg:hidden">
        <button
          type="button"
          onClick={goPrev}
          disabled={!prevSlug}
          aria-label="Previous photograph"
          className="rounded-full border border-[#CFC6B6] bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs text-foreground disabled:opacity-35"
        >
          &#9664;
        </button>
        <button
          type="button"
          onClick={zoomOut}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
          className="rounded-full border border-[#CFC6B6] bg-[#FAF8F5] px-3.5 py-1.5 font-mono text-xs font-bold text-foreground disabled:opacity-35"
        >
          &minus;
        </button>
        <span className="rounded-full border border-[#CFC6B6] bg-[#FAF8F5] px-3 py-1.5 font-mono text-[10px] font-semibold text-foreground/75">
          {zoom > 1 ? `${zoom.toFixed(2).replace(/\.00$/, "")}x` : "SET"}
        </span>
        <button
          type="button"
          onClick={zoomIn}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
          className="rounded-full border border-[#CFC6B6] bg-[#FAF8F5] px-3.5 py-1.5 font-mono text-xs font-bold text-foreground disabled:opacity-35"
        >
          +
        </button>
        <button
          type="button"
          onClick={goNext}
          disabled={!nextSlug}
          aria-label="Next photograph"
          className="rounded-full border border-[#CFC6B6] bg-[#FAF8F5] px-3 py-1.5 font-mono text-xs text-foreground disabled:opacity-35"
        >
          &#9654;
        </button>
      </div>

      {/* Camera Body Footer: Title, Availability & Liquid Heart */}
      <div className="mt-3.5 flex flex-wrap items-end justify-between gap-3 border-t border-[#D5CCB9] px-2 pt-3.5">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.22em] text-muted">
            <Camera className="h-3.5 w-3.5 text-accent" />
            <span>
              {painting.series} &middot; {painting.year}
            </span>
          </div>
          <h1 className="mt-1 font-serif text-2xl font-medium tracking-tight text-foreground sm:text-4xl">
            {painting.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-medium ${availability.badgeClass}`}
          >
            <span className={`h-2 w-2 rounded-full ${availability.dotClass}`} />
            {availability.label}
          </span>
          <span className="font-serif text-xl font-medium text-foreground">
            {painting.availability === "sold"
              ? "Private Collection"
              : formatPrice(painting.price, painting.currency)}
          </span>
          <LiquidHeartButton
            paintingId={painting.id}
            initialLiked={initialLiked}
            initialLikes={painting.likes ?? 0}
            size="sm"
          />
        </div>
      </div>
    </section>
  );
}
