"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Expand,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  getArtworkHref,
  isDrawingArtwork,
  isPaintingArtwork,
  isPhotographyArtwork,
} from "@/lib/categories";
import {
  AVAILABILITY_META,
  formatDimensions,
  formatPrice,
} from "@/lib/format";
import type { ArtistProfile, Painting } from "@/lib/types";
import { GalleryWallExperience } from "./GalleryWallExperience";
import { LiquidHeartButton } from "./LiquidHeartButton";

export interface InitialGalleryFilters {
  series?: string;
  medium?: string;
  availability?: string;
  maxPrice?: number | null;
  minPrice?: number | null;
  featuredOnly?: boolean;
  sort?: string;
  q?: string;
}

interface GalleryShowcaseProps {
  paintings: Painting[];
  profile: ArtistProfile;
  usingSampleData: boolean;
  initialFilters?: InitialGalleryFilters;
  isAdmin?: boolean;
  referenceNowMs?: number;
  initialLikedIds?: string[];
}

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

export function GalleryShowcase({
  paintings,
  profile,
  usingSampleData,
  initialFilters,
  isAdmin = false,
  referenceNowMs = 0,
  initialLikedIds = [],
}: GalleryShowcaseProps) {
  const filterKey = JSON.stringify(initialFilters ?? {});
  const [likedIds, setLikedIds] = useState<Set<string>>(
    () => new Set(initialLikedIds)
  );
  const [likesById, setLikesById] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const p of paintings) {
      map[p.id] = p.likes ?? 0;
    }
    return map;
  });

  const handleLikeChange = useCallback(
    (paintingId: string, liked: boolean, likes: number) => {
      setLikedIds((prev) => {
        const next = new Set(prev);
        if (liked) next.add(paintingId);
        else next.delete(paintingId);
        return next;
      });
      setLikesById((prev) => ({ ...prev, [paintingId]: likes }));
    },
    []
  );

  // Keep likes in sync when returning via browser Back / Next.js Router Cache
  useEffect(() => {
    let active = true;
    const syncLikes = async () => {
      try {
        const res = await fetch("/api/paintings/likes", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          likedIds?: string[];
          likesById?: Record<string, number>;
        };
        if (!active) return;
        if (Array.isArray(data.likedIds)) {
          setLikedIds(new Set(data.likedIds));
        }
        if (data.likesById && typeof data.likesById === "object") {
          setLikesById((prev) => ({ ...prev, ...data.likesById }));
        }
      } catch {
        // ignore network errors
      }
    };

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void syncLikes();
      }
    };

    window.addEventListener("pageshow", onPageShow);
    return () => {
      active = false;
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  return (
    <div className="w-full">
      {paintings.length > 0 && (
        <GalleryWallExperience
          paintings={paintings}
          profile={profile}
          likedIds={likedIds}
          likesById={likesById}
          onLikeChange={handleLikeChange}
          onExploreGrid={() =>
            document
              .getElementById("catalogue")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        />
      )}

      <GalleryCatalogueSection
        key={filterKey}
        paintings={paintings}
        profile={profile}
        usingSampleData={usingSampleData}
        initialFilters={initialFilters}
        isAdmin={isAdmin}
        referenceNowMs={referenceNowMs}
        likedIds={likedIds}
        likesById={likesById}
        onLikeChange={handleLikeChange}
      />
    </div>
  );
}

interface GalleryCatalogueSectionProps extends GalleryShowcaseProps {
  likedIds: Set<string>;
  likesById: Record<string, number>;
  onLikeChange: (paintingId: string, liked: boolean, likes: number) => void;
}

function GalleryCatalogueSection({
  paintings,
  profile,
  usingSampleData,
  initialFilters,
  isAdmin = false,
  referenceNowMs = 0,
  likedIds,
  likesById,
  onLikeChange: handleLikeChange,
}: GalleryCatalogueSectionProps) {
  const [selectedSeries, setSelectedSeries] = useState<string>(
    initialFilters?.series || "All"
  );
  const [availabilityFilter, setAvailabilityFilter] = useState<
    "all" | "available"
  >(initialFilters?.availability === "available" ? "available" : "all");
  const [mediumParam, setMediumParam] = useState<string>(
    initialFilters?.medium?.toLowerCase() || ""
  );
  const [newestOnly, setNewestOnly] = useState<boolean>(
    initialFilters?.sort === "newest"
  );
  const [mostLiked, setMostLiked] = useState<boolean>(
    initialFilters?.sort === "most_liked"
  );
  const [searchQuery, setSearchQuery] = useState(initialFilters?.q || "");
  const [searchExpanded, setSearchExpanded] = useState(
    Boolean(initialFilters?.q)
  );
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const hasRestoredRef = useRef(false);

  useEffect(() => {
    const hasUrlFilter = Boolean(
      initialFilters?.sort ||
      initialFilters?.series ||
      initialFilters?.medium ||
      initialFilters?.availability ||
      initialFilters?.featuredOnly ||
      initialFilters?.q
    );
    if (!hasUrlFilter && !hasRestoredRef.current) {
      hasRestoredRef.current = true;
      queueMicrotask(() => {
        try {
          const cookieMatch = document.cookie
            .split("; ")
            .find((row) => row.startsWith("nra_filters="));
          const cookieRaw = cookieMatch
            ? decodeURIComponent(cookieMatch.slice("nra_filters=".length))
            : null;
          const raw =
            window.sessionStorage.getItem("nibha_gallery_filters") || cookieRaw;
          if (raw) {
            const saved = JSON.parse(raw) as {
              selectedSeries?: string;
              availabilityFilter?: "all" | "available";
              mediumParam?: string;
              newestOnly?: boolean;
              mostLiked?: boolean;
              searchQuery?: string;
            };
            if (saved.selectedSeries) setSelectedSeries(saved.selectedSeries);
            if (saved.availabilityFilter)
              setAvailabilityFilter(saved.availabilityFilter);
            if (typeof saved.mediumParam === "string")
              setMediumParam(saved.mediumParam);
            if (typeof saved.newestOnly === "boolean")
              setNewestOnly(saved.newestOnly);
            if (typeof saved.mostLiked === "boolean")
              setMostLiked(saved.mostLiked);
            if (typeof saved.searchQuery === "string") {
              setSearchQuery(saved.searchQuery);
              if (saved.searchQuery.trim()) setSearchExpanded(true);
            }
          }
        } catch {
          // ignore storage errors
        }
      });
    }
  }, [initialFilters]);

  useEffect(() => {
    try {
      const serialized = JSON.stringify({
        selectedSeries,
        availabilityFilter,
        mediumParam,
        newestOnly,
        mostLiked,
        searchQuery,
      });
      window.sessionStorage.setItem("nibha_gallery_filters", serialized);
      document.cookie = `nra_filters=${encodeURIComponent(serialized)}; path=/; max-age=604800; SameSite=Lax`;
    } catch {
      // ignore storage errors
    }
  }, [
    selectedSeries,
    availabilityFilter,
    mediumParam,
    newestOnly,
    mostLiked,
    searchQuery,
  ]);

  const qualifyingSeries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of paintings) {
      if (!p.series || p.series === "Commissions") continue;
      counts.set(p.series, (counts.get(p.series) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, count]) => count > 2)
      .map(([name]) => name);
  }, [paintings]);

  const featuredPainting = useMemo(() => {
    const featured = paintings.find((p) => p.featured);
    if (featured) return featured;
    if (paintings.length === 0) return null;
    return [...paintings].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
  }, [paintings]);

  const filteredPaintings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = paintings.filter((painting) => {
      if (newestOnly && referenceNowMs > 0) {
        const createdMs = new Date(painting.createdAt).getTime();
        if (
          Number.isNaN(createdMs) ||
          referenceNowMs - createdMs > THREE_DAYS_MS
        ) {
          return false;
        }
      }
      if (selectedSeries !== "All" && painting.series !== selectedSeries) {
        return false;
      }
      if (
        availabilityFilter === "available" &&
        painting.availability !== "available"
      ) {
        return false;
      }
      if (mediumParam === "paintings" && !isPaintingArtwork(painting)) {
        return false;
      }
      if (mediumParam === "photography" && !isPhotographyArtwork(painting)) {
        return false;
      }
      if (mediumParam === "drawings" && !isDrawingArtwork(painting)) {
        return false;
      }
      if (q) {
        const normalizedQ = q.replace(/^#+/, "");
        const haystack = [
          painting.title,
          painting.medium,
          painting.series,
          String(painting.year),
          painting.description,
          ...(painting.tags ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q) && !haystack.includes(normalizedQ)) {
          return false;
        }
      }
      return true;
    });

    if (mostLiked) {
      return [...filtered].sort(
        (a, b) =>
          (likesById[b.id] ?? b.likes ?? 0) -
          (likesById[a.id] ?? a.likes ?? 0)
      );
    }

    if (newestOnly) {
      return [...filtered].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return filtered;
  }, [
    paintings,
    mostLiked,
    likesById,
    newestOnly,
    referenceNowMs,
    selectedSeries,
    availabilityFilter,
    mediumParam,
    searchQuery,
  ]);

  const activeLightbox =
    lightboxIndex !== null ? filteredPaintings[lightboxIndex] ?? null : null;

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const showPrev = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredPaintings.length === 0) return null;
      return (prev - 1 + filteredPaintings.length) % filteredPaintings.length;
    });
  }, [filteredPaintings.length]);

  const showNext = useCallback(() => {
    setLightboxIndex((prev) => {
      if (prev === null || filteredPaintings.length === 0) return null;
      return (prev + 1) % filteredPaintings.length;
    });
  }, [filteredPaintings.length]);

  useEffect(() => {
    const hasFilterParam = Boolean(
      initialFilters?.sort ||
      initialFilters?.series ||
      initialFilters?.medium ||
      initialFilters?.availability ||
      initialFilters?.featuredOnly ||
      initialFilters?.q
    );

    if (hasFilterParam) {
      document
        .getElementById("catalogue")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (window.location.hash) return;
    const navEntry = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (navEntry?.type === "reload" || navEntry?.type === "navigate") {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  }, [initialFilters]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showPrev();
      if (e.key === "ArrowRight") showNext();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, closeLightbox, showPrev, showNext]);

  return (
    <>
      <div className="mx-auto w-full max-w-7xl px-6 pb-24 pt-10 lg:px-10 lg:pt-14">
        {usingSampleData && (
          <div className="mb-10 flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-5 py-3.5 text-xs text-amber-950 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                <strong>Gallery Preview Mode:</strong> Showing curated sample
                works until MongoDB, Supabase, and Vercel Blob keys are added in{" "}
                <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono">
                  .env.development.local
                </code>
                .
              </span>
            </div>
            <Link
              href="/studio"
              className="shrink-0 font-medium uppercase tracking-[0.14em] text-amber-900 underline underline-offset-4"
            >
              Open Studio Setup &rarr;
            </Link>
          </div>
        )}

        {/* Exhibition Hero */}
        {featuredPainting ? (
          <section className="grid items-center gap-10 border-b border-border pb-16 lg:grid-cols-12 lg:gap-14">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.22em] text-muted">
                <span>{profile.artistName}</span>
                <span className="h-1 w-1 rounded-full bg-accent" />
                <span>Fine Art Studio</span>
              </div>

              <h1 className="font-serif text-4xl font-medium leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Quiet Moments &amp; Bold Lines on Paper and Canvas
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                From expressive ink drawings, sketching, line art, scribble art, mandalas, and Zentangle to layered watercolors, oils, acrylics, soft pastels, portraiture, botanical studies, leaf prints, Madhubani art, wall murals, and many more—discover original pieces made by hand and open for commission.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href={getArtworkHref(featuredPainting)}
                  className="inline-flex items-center gap-2.5 rounded-full bg-foreground px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-background transition-colors hover:bg-accent"
                >
                  Explore &ldquo;{featuredPainting.title}&rdquo;
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/inquire"
                  className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-foreground transition-colors hover:border-foreground"
                >
                  Commission Inquiry
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <Link
                href={getArtworkHref(featuredPainting)}
                className="group block rounded-2xl border border-border bg-surface-elevated p-4 shadow-[0_20px_50px_rgba(26,24,22,0.06)] transition-transform duration-500 hover:-translate-y-1 sm:p-6"
              >
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-accent">
                  Featured Work &middot; {featuredPainting.series}
                </p>
                <div
                  className="relative w-full overflow-hidden rounded-lg bg-surface"
                  style={{
                    aspectRatio: `${featuredPainting.imageWidth} / ${featuredPainting.imageHeight}`,
                    maxHeight: "540px",
                  }}
                >
                  <Image
                    src={featuredPainting.imageUrl}
                    alt={featuredPainting.title}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 pt-1">
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-foreground">
                      {featuredPainting.title}
                    </h2>
                    <p className="text-xs text-muted">
                      {featuredPainting.medium}
                      {!isPhotographyArtwork(featuredPainting) && (
                        <> &middot; {formatDimensions(featuredPainting.dimensions)}</>
                      )}{" "}
                      &middot; {featuredPainting.year}
                    </p>
                  </div>
                  <span className="text-xs font-medium uppercase tracking-[0.14em] text-foreground">
                    {formatPrice(
                      featuredPainting.price,
                      featuredPainting.currency
                    )}
                  </span>
                </div>
              </Link>
            </div>
          </section>
        ) : (
          <section className="border-b border-border pb-14">
            <h1 className="font-serif text-4xl font-medium sm:text-5xl">
              {profile.artistName}
            </h1>
            <p className="mt-4 max-w-2xl text-base text-muted">
              {profile.statement}
            </p>
          </section>
        )}

        {/* Filter & Search Bar */}
        <section id="catalogue" className="scroll-mt-24 pt-12">
          <div className="flex flex-col gap-5 border-b border-border pb-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-wrap items-center gap-2 lg:max-w-[50%]">
              <button
                type="button"
                onClick={() => {
                  setSelectedSeries("All");
                  setMediumParam("");
                  setNewestOnly(false);
                  setMostLiked(false);
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-[0.12em] uppercase transition-colors ${!newestOnly &&
                  !mostLiked &&
                  !mediumParam &&
                  selectedSeries === "All"
                  ? "bg-foreground text-background"
                  : "border border-border bg-surface/50 text-muted hover:border-foreground hover:text-foreground"
                  }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewestOnly(true);
                  setMostLiked(false);
                  setSelectedSeries("All");
                  setMediumParam("");
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-[0.12em] uppercase transition-colors ${newestOnly
                  ? "bg-foreground text-background"
                  : "border border-border bg-surface/50 text-muted hover:border-foreground hover:text-foreground"
                  }`}
              >
                New Arrivals
              </button>
              <button
                type="button"
                onClick={() => {
                  setMostLiked(true);
                  setNewestOnly(false);
                  setSelectedSeries("All");
                  setMediumParam("");
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-[0.12em] uppercase transition-colors ${mostLiked
                  ? "bg-foreground text-background"
                  : "border border-border bg-surface/50 text-muted hover:border-foreground hover:text-foreground"
                  }`}
              >
                Most Liked
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedSeries("Commissions");
                  setMediumParam("");
                  setNewestOnly(false);
                  setMostLiked(false);
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-[0.12em] uppercase transition-colors ${!newestOnly &&
                  !mostLiked &&
                  !mediumParam &&
                  selectedSeries === "Commissions"
                  ? "bg-foreground text-background"
                  : "border border-border bg-surface/50 text-muted hover:border-foreground hover:text-foreground"
                  }`}
              >
                Commissions
              </button>
              {qualifyingSeries.map((series) => {
                const active =
                  !newestOnly &&
                  !mostLiked &&
                  !mediumParam &&
                  selectedSeries === series;
                return (
                  <button
                    key={series}
                    type="button"
                    onClick={() => {
                      setSelectedSeries(series);
                      setMediumParam("");
                      setNewestOnly(false);
                      setMostLiked(false);
                    }}
                    className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-[0.12em] uppercase transition-colors ${active
                      ? "bg-foreground text-background"
                      : "border border-border bg-surface/50 text-muted hover:border-foreground hover:text-foreground"
                      }`}
                  >
                    {series}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex rounded-full border border-border bg-surface/40 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setAvailabilityFilter("all")}
                  className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${availabilityFilter === "all"
                    ? "bg-surface-elevated text-foreground shadow-xs"
                    : "text-muted hover:text-foreground"
                    }`}
                >
                  All Works
                </button>
                <button
                  type="button"
                  onClick={() => setAvailabilityFilter("available")}
                  className={`rounded-full px-3.5 py-1.5 font-medium transition-colors ${availabilityFilter === "available"
                    ? "bg-surface-elevated text-foreground shadow-xs"
                    : "text-muted hover:text-foreground"
                    }`}
                >
                  Available
                </button>
              </div>

              <div
                onMouseEnter={() => setSearchExpanded(true)}
                onMouseLeave={() => {
                  if (
                    !searchQuery.trim() &&
                    document.activeElement !== searchInputRef.current
                  ) {
                    setSearchExpanded(false);
                  }
                }}
                className="relative"
              >
                {searchExpanded ? (
                  <div className="relative min-w-[220px] flex-1 sm:flex-initial">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onBlur={() => {
                        if (!searchQuery.trim()) {
                          setSearchExpanded(false);
                        }
                      }}
                      placeholder="Search title, medium, tags, year..."
                      className="w-full rounded-full border border-border bg-surface-elevated py-2 pl-9 pr-4 text-xs text-foreground outline-none transition-colors focus:border-accent"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchExpanded(true);
                      requestAnimationFrame(() => searchInputRef.current?.focus());
                    }}
                    aria-label="Open search"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-elevated text-muted transition-colors hover:border-foreground hover:text-foreground"
                  >
                    <Search className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Portfolio Grid */}
          {filteredPaintings.length === 0 ? (
            <div className="my-16 rounded-2xl border border-dashed border-border bg-surface/40 px-6 py-16 text-center">
              <p className="font-serif text-2xl text-foreground">
                No art match your current filter
              </p>
              {paintings.length > 0 ? (
                <>
                  <p className="mt-2 text-sm text-muted">
                    Try clearing your search or selecting another series.
                  </p>
                  <div className="mt-6 flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSeries("All");
                        setAvailabilityFilter("all");
                        setMediumParam("");
                        setNewestOnly(false);
                        setSearchQuery("");
                      }}
                      className="rounded-full border border-foreground px-5 py-2 text-xs font-medium uppercase tracking-[0.16em]"
                    >
                      Reset Filters
                    </button>
                  </div>
                </>
              ) : isAdmin ? (
                <>
                  <p className="mt-2 text-sm text-muted">
                    Post your first painting from the Artist Studio to open the
                    gallery.
                  </p>
                  <div className="mt-6 flex justify-center gap-3">
                    <Link
                      href="/studio?action=new"
                      className="rounded-full bg-foreground px-5 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-background"
                    >
                      Post First Painting
                    </Link>
                  </div>
                </>
              ) : null}
            </div>
          ) : (
            <div className="mt-10 columns-1 gap-8 sm:columns-2 lg:columns-3">
              {filteredPaintings.map((painting, idx) => {
                const availability = AVAILABILITY_META[painting.availability];
                return (
                  <article
                    key={painting.id}
                    className="mb-8 break-inside-avoid rounded-2xl border border-border/80 bg-surface-elevated p-3.5 shadow-[0_12px_30px_rgba(26,24,22,0.04)] transition-all duration-300 hover:border-foreground/30 hover:shadow-[0_18px_40px_rgba(26,24,22,0.08)]"
                  >
                    <div className="group relative overflow-hidden rounded-xl bg-surface">
                      <Link
                        href={getArtworkHref(painting)}
                        className="block"
                        style={{
                          aspectRatio: `${painting.imageWidth} / ${painting.imageHeight}`,
                        }}
                      >
                        <Image
                          src={painting.imageUrl}
                          alt={painting.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                      </Link>

                      <button
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        aria-label={`Quick preview ${painting.title}`}
                        className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow-sm backdrop-blur-sm transition-opacity group-hover:opacity-100 focus:opacity-100"
                      >
                        <Expand className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="px-1.5 pb-1 pt-4">
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          href={getArtworkHref(painting)}
                          className="font-serif text-2xl font-medium leading-snug text-foreground transition-colors hover:text-accent"
                        >
                          {painting.title}
                        </Link>
                        <span className="shrink-0 pt-1 text-xs font-medium text-muted">
                          {painting.year}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-muted">
                        {painting.medium}
                        {!isPhotographyArtwork(painting) && (
                          <> &middot; {formatDimensions(painting.dimensions)}</>
                        )}
                      </p>

                      {painting.tags && painting.tags.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {painting.tags.slice(0, 3).map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                setSearchExpanded(true);
                                setSearchQuery(tag);
                              }}
                              className="rounded-full border border-border/80 bg-surface/60 px-2 py-0.5 text-[10px] font-medium text-muted transition-colors hover:border-foreground hover:text-foreground"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs">
                        <span className="inline-flex items-center gap-1.5 text-muted">
                          <span
                            className={`h-2 w-2 rounded-full ${availability.dotClass}`}
                          />
                          {availability.label}
                        </span>
                        <div className="flex items-center gap-2.5">
                          <span className="font-medium text-foreground">
                            {painting.availability === "sold"
                              ? "Private Collection"
                              : formatPrice(painting.price, painting.currency)}
                          </span>
                          <LiquidHeartButton
                            paintingId={painting.id}
                            liked={likedIds.has(painting.id)}
                            likes={likesById[painting.id] ?? painting.likes ?? 0}
                            onChange={handleLikeChange}
                          />
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Lightbox Modal */}
      {activeLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/85 p-4 backdrop-blur-sm sm:p-8"
          onClick={closeLightbox}
          role="dialog"
          aria-modal="true"
          aria-label={activeLightbox.title}
        >
          <div
            className="relative grid max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-background shadow-2xl lg:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={closeLightbox}
              aria-label="Close preview"
              className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background/90 text-foreground transition-colors hover:bg-foreground hover:text-background"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative flex min-h-[320px] items-center justify-center bg-surface p-6 lg:col-span-7 lg:min-h-[540px]">
              <div
                className="relative max-h-[70vh] w-full overflow-hidden rounded-lg shadow-lg"
                style={{
                  aspectRatio: `${activeLightbox.imageWidth} / ${activeLightbox.imageHeight}`,
                }}
              >
                <Image
                  src={activeLightbox.imageUrl}
                  alt={activeLightbox.title}
                  fill
                  sizes="(max-width: 1024px) 90vw, 60vw"
                  className="object-contain"
                />
              </div>

              {filteredPaintings.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrev}
                    aria-label="Previous painting"
                    className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-sm transition-colors hover:bg-foreground hover:text-background"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={showNext}
                    aria-label="Next painting"
                    className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-sm transition-colors hover:bg-foreground hover:text-background"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-col justify-between overflow-y-auto p-6 sm:p-8 lg:col-span-5">
              <div className="space-y-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
                  {activeLightbox.series} &middot; {activeLightbox.year}
                </p>
                <h2 className="font-serif text-3xl font-medium text-foreground">
                  {activeLightbox.title}
                </h2>
                <p className="text-sm text-muted">
                  {activeLightbox.medium}
                  {!isPhotographyArtwork(activeLightbox) && (
                    <> &middot; {formatDimensions(activeLightbox.dimensions)}</>
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs">
                    <span
                      className={`h-2 w-2 rounded-full ${AVAILABILITY_META[activeLightbox.availability].dotClass
                        }`}
                    />
                    <span>
                      {AVAILABILITY_META[activeLightbox.availability].label}
                    </span>
                    <span className="text-muted">&middot;</span>
                    <span className="font-medium">
                      {formatPrice(
                        activeLightbox.price,
                        activeLightbox.currency
                      )}
                    </span>
                  </div>
                  <LiquidHeartButton
                    key={activeLightbox.id}
                    paintingId={activeLightbox.id}
                    liked={likedIds.has(activeLightbox.id)}
                    likes={
                      likesById[activeLightbox.id] ?? activeLightbox.likes ?? 0
                    }
                    size="sm"
                    onChange={handleLikeChange}
                  />
                </div>

                {activeLightbox.description && (
                  <p className="pt-2 text-sm leading-relaxed text-foreground/85">
                    {activeLightbox.description}
                  </p>
                )}
              </div>

              <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6">
                <Link
                  href={getArtworkHref(activeLightbox)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-5 py-3 text-xs font-medium uppercase tracking-[0.16em] text-background transition-colors hover:bg-accent"
                >
                  {isPhotographyArtwork(activeLightbox)
                    ? "View Full Photograph Page"
                    : "View Full Artwork Page"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`${getArtworkHref(activeLightbox)}#inquire`}
                  className="inline-flex items-center justify-center rounded-full border border-border px-5 py-3 text-xs font-medium uppercase tracking-[0.16em] text-foreground transition-colors hover:border-foreground"
                >
                  Inquire About This Piece
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
