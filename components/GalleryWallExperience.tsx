"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { ArrowDown, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { getArtworkHref, isPhotographyArtwork } from "@/lib/categories";
import {
  AVAILABILITY_META,
  formatDimensions,
  formatPrice,
} from "@/lib/format";
import type { ArtistProfile, Painting } from "@/lib/types";
import { DividedPaintingDetails } from "./DividedPaintingDetails";
import { PhotographDetails } from "./PhotographDetails";

interface GalleryWallExperienceProps {
  paintings: Painting[];
  profile: ArtistProfile;
  likedIds?: Set<string>;
  likesById?: Record<string, number>;
  onLikeChange?: (paintingId: string, liked: boolean, likes: number) => void;
  onExploreGrid?: () => void;
}

type ZoomPhase = "idle" | "entering" | "open" | "exiting";

function getWallAspectRatio(painting: Painting): number {
  const ratio = painting.imageWidth / painting.imageHeight;
  return Math.min(Math.max(ratio, 0.68), 1.45);
}

function GalleryWallBackdrop({ lit = false }: { lit?: boolean }) {
  return (
    <>
      {/* Moody warm taupe museum wall */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(122deg, #B3A59B 0%, #988A7F 38%, #83756B 72%, #74675E 100%)",
        }}
      />
      {/* Soft diagonal window daylight beam from top-left */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-0 h-full w-3/5 opacity-55"
        style={{
          background:
            "linear-gradient(112deg, rgba(245,237,228,0.4) 0%, rgba(245,237,228,0.1) 42%, rgba(245,237,228,0) 70%)",
        }}
      />
      {/* Warm downward illumination cast by the overhead tube light (only when zoomed in) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[78%] transition-opacity duration-700 ease-out ${
          lit ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background:
            "radial-gradient(ellipse 52% 62% at 50% 8%, rgba(255,249,240,0.6) 0%, rgba(255,244,230,0.24) 46%, rgba(255,244,230,0) 82%)",
        }}
      />
    </>
  );
}

function OverheadTubeLight({
  wide = false,
  lit = false,
}: {
  wide?: boolean;
  lit?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-0 z-10 flex -translate-x-1/2 flex-col items-center"
    >
      {/* Twin vertical suspension rods */}
      <div className="flex w-20 justify-between sm:w-28">
        <span className="h-7 w-[1.5px] bg-gradient-to-b from-white/75 to-stone-300/60 sm:h-11" />
        <span className="h-7 w-[1.5px] bg-gradient-to-b from-white/75 to-stone-300/60 sm:h-11" />
      </div>

      {/* Linear fixture: unlit brushed metal in room view, glowing white LED when zoomed in */}
      <div
        className={`relative rounded-full transition-all duration-700 ease-out ${
          wide
            ? "h-[9px] w-[190px] sm:w-[440px]"
            : "h-[8px] w-[170px] sm:w-[370px]"
        } ${
          lit
            ? "bg-gradient-to-b from-[#CFCAC4] via-[#F4F1ED] to-[#FFFFFF] shadow-[0_2px_12px_rgba(255,255,255,0.95),0_12px_38px_8px_rgba(255,247,235,0.72),0_30px_85px_24px_rgba(255,243,225,0.4)]"
            : "bg-gradient-to-b from-[#A8A19A] via-[#BFB8B1] to-[#98918A] shadow-[0_3px_8px_rgba(26,24,22,0.22)]"
        }`}
      >
        <span
          className={`absolute inset-x-1 bottom-0 h-[3px] rounded-full transition-opacity duration-700 ${
            lit ? "bg-white opacity-100" : "bg-stone-300/40 opacity-30"
          }`}
        />
      </div>

      {/* Soft light halo directly underneath the tube when lit */}
      <div
        className={`-mt-1 rounded-full blur-2xl transition-opacity duration-700 ease-out ${
          wide
            ? "h-24 w-[280px] sm:h-28 sm:w-[600px]"
            : "h-16 w-[240px] sm:h-20 sm:w-[460px]"
        } ${lit ? "opacity-100" : "opacity-0"}`}
        style={{
          background:
            "radial-gradient(ellipse at 50% 0%, rgba(255,251,244,0.62) 0%, rgba(255,246,232,0) 75%)",
        }}
      />
    </div>
  );
}

export function GalleryWallExperience({
  paintings,
  profile,
  likedIds,
  likesById,
  onLikeChange,
  onExploreGrid,
}: GalleryWallExperienceProps) {
  const initialIndex = Math.max(
    0,
    paintings.findIndex((p) => p.featured)
  );
  const [activeIndex, setActiveIndex] = useState<number>(initialIndex);
  const [zoomedPainting, setZoomedPainting] = useState<Painting | null>(null);
  const [zoomPhase, setZoomPhase] = useState<ZoomPhase>("idle");
  const [translateX, setTranslateX] = useState<number>(0);
  const [headerHeight, setHeaderHeight] = useState<number>(73);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const zoomScrollRef = useRef<HTMLDivElement | null>(null);
  const zoomedFrameRef = useRef<HTMLDivElement | null>(null);
  const sourceRectRef = useRef<DOMRect | null>(null);
  const pointerStartX = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const clearScheduled = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const updateTrackPosition = useCallback(() => {
    const viewport = viewportRef.current;
    const activeCard = cardRefs.current[activeIndex];
    if (!viewport || !activeCard) return;

    const viewportCenter = viewport.clientWidth / 2;
    const cardCenter = activeCard.offsetLeft + activeCard.offsetWidth / 2;
    setTranslateX(viewportCenter - cardCenter);
  }, [activeIndex]);

  useLayoutEffect(() => {
    updateTrackPosition();
  }, [updateTrackPosition, paintings.length]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const observer = new ResizeObserver(() => {
      updateTrackPosition();
    });
    observer.observe(viewport);
    window.addEventListener("resize", updateTrackPosition);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateTrackPosition);
    };
  }, [updateTrackPosition]);

  useEffect(() => {
    const header = document.getElementById("site-header");
    if (!header) return;

    const syncHeight = () => {
      const h = Math.round(header.getBoundingClientRect().height);
      if (h > 0) setHeaderHeight(h);
    };
    syncHeight();

    const observer = new ResizeObserver(syncHeight);
    observer.observe(header);
    window.addEventListener("resize", syncHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncHeight);
    };
  }, []);

  useEffect(() => {
    return () => clearScheduled();
  }, [clearScheduled]);

  const openZoom = useCallback(
    (painting: Painting, index: number) => {
      clearScheduled();
      const cardEl = cardRefs.current[index];
      sourceRectRef.current = cardEl ? cardEl.getBoundingClientRect() : null;
      setActiveIndex(index);
      setZoomedPainting(painting);
      setZoomPhase("entering");
    },
    [clearScheduled]
  );

  const closeZoom = useCallback(() => {
    if (!zoomedPainting || zoomPhase === "exiting") return;
    clearScheduled();

    const scrollEl = zoomScrollRef.current;
    const frameEl = zoomedFrameRef.current;
    const cardEl = cardRefs.current[activeIndex];
    const isNearTop = !scrollEl || scrollEl.scrollTop < 40;

    setZoomPhase("exiting");

    if (isNearTop && frameEl && cardEl) {
      const currentRect = frameEl.getBoundingClientRect();
      const destRect = cardEl.getBoundingClientRect();
      const dx =
        destRect.left +
        destRect.width / 2 -
        (currentRect.left + currentRect.width / 2);
      const dy =
        destRect.top +
        destRect.height / 2 -
        (currentRect.top + currentRect.height / 2);
      const scale = destRect.width / currentRect.width;

      frameEl.style.transition =
        "transform 720ms cubic-bezier(0.22, 1, 0.36, 1)";
      frameEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`;

      timerRef.current = window.setTimeout(() => {
        setZoomedPainting(null);
        setZoomPhase("idle");
      }, 730);
    } else {
      if (frameEl) {
        frameEl.style.transition =
          "transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease";
        frameEl.style.transform = "scale(0.94)";
        frameEl.style.opacity = "0";
      }
      timerRef.current = window.setTimeout(() => {
        setZoomedPainting(null);
        setZoomPhase("idle");
      }, 390);
    }
  }, [activeIndex, clearScheduled, zoomPhase, zoomedPainting]);

  // Run FLIP enter animation cleanly before paint
  useLayoutEffect(() => {
    if (!zoomedPainting || zoomPhase !== "entering") return;

    if (zoomScrollRef.current) {
      zoomScrollRef.current.scrollTop = 0;
    }

    const frameEl = zoomedFrameRef.current;
    const sourceRect = sourceRectRef.current;

    if (!frameEl || !sourceRect) {
      rafRef.current = window.requestAnimationFrame(() => {
        setZoomPhase("open");
      });
      return;
    }

    const targetRect = frameEl.getBoundingClientRect();
    const dx =
      sourceRect.left +
      sourceRect.width / 2 -
      (targetRect.left + targetRect.width / 2);
    const dy =
      sourceRect.top +
      sourceRect.height / 2 -
      (targetRect.top + targetRect.height / 2);
    const scale = sourceRect.width / targetRect.width;

    frameEl.style.transition = "none";
    frameEl.style.opacity = "1";
    frameEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`;
    void frameEl.offsetWidth;

    rafRef.current = window.requestAnimationFrame(() => {
      frameEl.style.transition =
        "transform 820ms cubic-bezier(0.22, 1, 0.36, 1)";
      frameEl.style.transform = "translate3d(0px, 0px, 0) scale(1)";
      setZoomPhase("open");
    });
  }, [zoomedPainting, zoomPhase]);

  useEffect(() => {
    if (!zoomedPainting) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        closeZoom();
      }
    }

    function onHeaderLinkClick(e: MouseEvent) {
      if (!(e.target instanceof Element)) return;
      if (!e.target.closest("a")) return;

      clearScheduled();
      document.body.style.overflow = previousOverflow;
      setZoomedPainting(null);
      setZoomPhase("idle");
    }

    const header = document.getElementById("site-header");
    header?.addEventListener("click", onHeaderLinkClick, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      header?.removeEventListener("click", onHeaderLinkClick, true);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [zoomedPainting, closeZoom, clearScheduled]);

  const goPrev = useCallback(() => {
    if (paintings.length === 0 || zoomedPainting) return;
    setActiveIndex(
      (prev) => (prev - 1 + paintings.length) % paintings.length
    );
  }, [paintings.length, zoomedPainting]);

  const goNext = useCallback(() => {
    if (paintings.length === 0 || zoomedPainting) return;
    setActiveIndex((prev) => (prev + 1) % paintings.length);
  }, [paintings.length, zoomedPainting]);

  if (paintings.length === 0) {
    return null;
  }

  const isWallHidden = zoomPhase === "entering" || zoomPhase === "open";
  const isZoomContentVisible = zoomPhase === "open";

  return (
    <>
      <section
        aria-label="Interactive Gallery Wall"
        className="relative w-full overflow-hidden border-b border-border bg-[#8D7F75]"
      >
        <GalleryWallBackdrop />
        <OverheadTubeLight />

        {/* Concrete Gallery Floor */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-20 border-t border-black/15 transition-opacity duration-500 sm:h-24 ${
            isWallHidden ? "opacity-0" : "opacity-100"
          }`}
          style={{
            background:
              "linear-gradient(180deg, rgba(196,188,179,0.94) 0%, rgba(168,160,151,0.98) 100%)",
          }}
        />

        {/* Top Floating Exhibition Label */}
        <div
          className={`relative z-20 mx-auto flex max-w-7xl items-center justify-between px-4 pt-14 text-[11px] font-medium uppercase tracking-[0.22em] text-white/90 transition-opacity duration-500 sm:px-6 sm:pt-7 lg:px-10 ${
            isWallHidden ? "opacity-0" : "opacity-100"
          }`}
        >
          <span>Exhibition Room</span>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-white/75">
              {activeIndex + 1} / {paintings.length}
            </span>
            {onExploreGrid && (
              <button
                type="button"
                onClick={onExploreGrid}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/20 px-3.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-foreground"
              >
                Catalogue Grid
                <ArrowDown className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Sliding Wall Track */}
        <div
          ref={viewportRef}
          onPointerDown={(e) => {
            pointerStartX.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (pointerStartX.current === null) return;
            const delta = e.clientX - pointerStartX.current;
            pointerStartX.current = null;
            if (delta > 50) goPrev();
            if (delta < -50) goNext();
          }}
          className="relative z-10 flex min-h-[500px] select-none items-center pt-12 pb-36 sm:min-h-[600px] sm:pt-16 sm:pb-40"
        >
          <div
            className="flex items-center gap-10 transition-transform duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:gap-16 lg:gap-24"
            style={{
              transform: `translate3d(${translateX}px, 0, 0)`,
            }}
          >
            {paintings.map((painting, idx) => {
              const isActive = idx === activeIndex;
              const isThisZoomed =
                zoomedPainting !== null && zoomedPainting.id === painting.id;
              const clampedRatio = getWallAspectRatio(painting);

              return (
                <button
                  key={painting.id}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => {
                    if (zoomedPainting) return;
                    if (isActive) {
                      openZoom(painting, idx);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  aria-label={
                    isActive
                      ? `Zoom into ${painting.title}`
                      : `Slide to ${painting.title}`
                  }
                  className={`group relative shrink-0 text-left transition-all duration-500 ease-out focus:outline-none ${
                    isThisZoomed
                      ? "z-20 opacity-0"
                      : isWallHidden
                        ? "pointer-events-none z-10 scale-95 opacity-0"
                        : isActive
                          ? "z-20 scale-100 opacity-100"
                          : "z-10 scale-[0.92] opacity-80 hover:opacity-100"
                  }`}
                  style={{
                    height: "clamp(280px, 46vh, 410px)",
                    aspectRatio: `${clampedRatio}`,
                  }}
                >
                  <div className="relative h-full w-full overflow-hidden bg-[#ECE6DD] shadow-[0_26px_45px_-12px_rgba(26,24,22,0.42),-10px_14px_24px_rgba(26,24,22,0.16)] transition-transform duration-500 group-hover:-translate-y-0.5">
                    <Image
                      src={painting.imageUrl}
                      alt={painting.title}
                      fill
                      draggable={false}
                      priority={idx < 3}
                      sizes="(max-width: 640px) 75vw, 420px"
                      className="pointer-events-none select-none object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />

                    {/* Hover sheen gradient */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-white/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                    />

                    {/* Hover Painting Label & Zoom Ring */}
                    <div className="absolute inset-0 flex flex-col justify-between p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                      <div className="flex justify-end">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/75 bg-black/20 text-white opacity-0 backdrop-blur-xs transition-all duration-300 group-hover:scale-105 group-hover:opacity-100">
                          <ZoomIn className="h-4 w-4" />
                        </span>
                      </div>

                      <div>
                        <p className="font-serif text-xl italic text-white drop-shadow sm:text-2xl">
                          {painting.title}
                        </p>
                        <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/85">
                          {painting.series} &middot; {painting.year}
                        </p>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Left / Right Wall Navigation Arrows */}
          {paintings.length > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Slide to previous painting"
                className={`absolute left-4 top-1/2 z-30 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-white/75 text-foreground shadow-md backdrop-blur-sm transition-all duration-400 hover:scale-105 hover:bg-white sm:left-6 ${
                  isWallHidden ? "pointer-events-none opacity-0" : "opacity-100"
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Slide to next painting"
                className={`absolute right-4 top-1/2 z-30 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-white/75 text-foreground shadow-md backdrop-blur-sm transition-all duration-400 hover:scale-105 hover:bg-white sm:right-6 ${
                  isWallHidden ? "pointer-events-none opacity-0" : "opacity-100"
                }`}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        {/* Bottom Thumbnail Filmstrip Dock straddling the wall/floor border */}
        <div
          className={`absolute inset-x-0 bottom-20 z-30 mx-auto flex max-w-4xl translate-y-1/2 flex-col items-center px-4 transition-all duration-500 sm:bottom-24 ${
            isWallHidden
              ? "pointer-events-none translate-y-8 opacity-0"
              : "opacity-100"
          }`}
        >
          <div className="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-lg border border-white/70 bg-white/90 p-1.5 shadow-[0_14px_35px_rgba(26,24,22,0.16)] backdrop-blur-md">
            {paintings.map((painting, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={painting.id}
                  type="button"
                  draggable={false}
                  onDragStart={(e) => e.preventDefault()}
                  onMouseEnter={() => {
                    if (!zoomedPainting) setActiveIndex(idx);
                  }}
                  onClick={() => {
                    if (zoomedPainting) return;
                    if (isActive) {
                      openZoom(painting, idx);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  aria-label={`Select ${painting.title}`}
                  className={`relative h-10 w-10 shrink-0 select-none overflow-hidden rounded-sm transition-all duration-300 sm:h-11 sm:w-11 ${
                    isActive
                      ? "scale-105 opacity-100 ring-1 ring-foreground shadow-xs"
                      : "opacity-45 hover:opacity-85"
                  }`}
                >
                  <Image
                    src={painting.imageUrl}
                    alt={painting.title}
                    fill
                    draggable={false}
                    sizes="48px"
                    className="pointer-events-none select-none object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Seamless FLIP Zoom + Divided Multi-Piece Artwork Modal (below persistent top bar) */}
      {zoomedPainting && (
        <div
          ref={zoomScrollRef}
          className="fixed inset-x-0 bottom-0 z-50 overflow-y-auto"
          style={{ top: `${headerHeight}px` }}
          role="dialog"
          aria-modal="true"
          aria-label={`${zoomedPainting.title} zoomed gallery view`}
        >
          {/* Stage 1: Zoomed Gallery Wall Showcase */}
          <div className="relative flex min-h-[calc(100vh-80px)] flex-col items-center justify-center overflow-hidden px-6 pb-12 pt-16 sm:px-10 sm:pt-20">
            {/* Crossfading Wall + Igniting Tube Light */}
            <div
              className={`pointer-events-none absolute inset-0 transition-opacity duration-600 ease-out ${
                isZoomContentVisible ? "opacity-100" : "opacity-0"
              }`}
            >
              <GalleryWallBackdrop lit={isZoomContentVisible} />
              <OverheadTubeLight wide lit={isZoomContentVisible} />
            </div>

            {/* Floating Top Close Control inside gallery wall (top-right corner) */}
            <div
              className={`absolute right-3 top-4 z-30 transition-opacity duration-500 sm:right-10 sm:top-5 ${
                isZoomContentVisible
                  ? "opacity-100 delay-200"
                  : "pointer-events-none opacity-0"
              }`}
            >
              <button
                type="button"
                onClick={closeZoom}
                className="rounded-full border border-white/25 bg-black/25 px-3 py-0.5 font-serif text-base italic text-white backdrop-blur-sm transition-colors hover:bg-white/15 hover:text-white sm:border-transparent sm:bg-transparent sm:px-5 sm:py-1.5 sm:text-3xl sm:backdrop-blur-none"
              >
                Close
              </button>
            </div>

            {/* Artwork Header + FLIP Shared-Element Painting Frame */}
            <div className="relative z-20 flex w-full max-w-4xl flex-col items-center text-center">
              <div
                className={`transition-all duration-700 ease-out ${
                  isZoomContentVisible
                    ? "translate-y-0 opacity-100 delay-250"
                    : "translate-y-3 opacity-0"
                }`}
              >
                <h2 className="font-serif text-3xl font-medium tracking-[0.14em] text-white uppercase sm:text-4xl">
                  {zoomedPainting.title}
                </h2>
                <p className="mt-1.5 text-[11px] uppercase tracking-[0.22em] text-white/75">
                  {zoomedPainting.series}, {zoomedPainting.year}
                </p>
              </div>

              {/* FLIP Target Painting Frame (exact wall aspect ratio for seamless morph) */}
              <div className="relative mt-6 flex w-full justify-center">
                <div
                  ref={zoomedFrameRef}
                  className="relative overflow-hidden bg-[#ECE6DD] shadow-[0_34px_70px_-14px_rgba(26,24,22,0.55)] will-change-transform"
                  style={{
                    height: "clamp(320px, 56vh, 520px)",
                    aspectRatio: `${getWallAspectRatio(zoomedPainting)}`,
                  }}
                >
                  <Image
                    src={zoomedPainting.imageUrl}
                    alt={zoomedPainting.title}
                    fill
                    draggable={false}
                    priority
                    sizes="(max-width: 1024px) 92vw, 760px"
                    className="pointer-events-none select-none object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Technical Specs Strip */}
            <div
              className={`relative z-20 mt-10 flex flex-col items-center gap-2 text-center transition-all duration-700 ease-out ${
                isZoomContentVisible
                  ? "translate-y-0 opacity-100 delay-300"
                  : "translate-y-4 opacity-0"
              }`}
            >
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-white">
                {AVAILABILITY_META[zoomedPainting.availability].label} &middot;{" "}
                {formatPrice(zoomedPainting.price, zoomedPainting.currency)}
              </p>
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/80">
                {!isPhotographyArtwork(zoomedPainting) && (
                  <>{formatDimensions(zoomedPainting.dimensions)} &middot; </>
                )}
                {zoomedPainting.medium}
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.22em] text-white/75">
                {isPhotographyArtwork(zoomedPainting)
                  ? "Scroll to view photograph details"
                  : "Scroll to inspect divided detail pieces"}
                <ArrowDown className="h-3 w-3 animate-bounce" />
              </span>
            </div>
          </div>

          {/* Stage 2: Divided Multi-Piece Editorial Breakdown (Paintings/Drawings) or Clean Editorial (Photography) */}
          <div
            className={`transition-opacity duration-500 ${
              isZoomContentVisible ? "opacity-100 delay-300" : "opacity-0"
            }`}
          >
            {isPhotographyArtwork(zoomedPainting) ? (
              <PhotographDetails
                painting={zoomedPainting}
                artistName={profile.artistName}
                liked={likedIds?.has(zoomedPainting.id)}
                likes={likesById?.[zoomedPainting.id] ?? zoomedPainting.likes ?? 0}
                onLikeChange={onLikeChange}
                showActions
              />
            ) : (
              <DividedPaintingDetails
                painting={zoomedPainting}
                artistName={profile.artistName}
                liked={likedIds?.has(zoomedPainting.id)}
                likes={likesById?.[zoomedPainting.id] ?? zoomedPainting.likes ?? 0}
                onLikeChange={onLikeChange}
                showActions
              />
            )}

            <div
              className={`border-t border-border px-6 py-8 text-center ${
                isPhotographyArtwork(zoomedPainting)
                  ? "bg-[#FAF8F5]"
                  : "bg-[#F5F2ED]"
              }`}
            >
              <Link
                href={getArtworkHref(zoomedPainting)}
                onClick={() => {
                  clearScheduled();
                  setZoomedPainting(null);
                  setZoomPhase("idle");
                }}
                className="text-xs font-medium uppercase tracking-[0.2em] text-muted underline underline-offset-4 hover:text-foreground"
              >
                {isPhotographyArtwork(zoomedPainting)
                  ? "Continue to Photograph Page & Inquiry →"
                  : "Continue to Full Provenance & Inquiry Form →"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
