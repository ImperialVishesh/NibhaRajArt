import { cookies } from "next/headers";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { BackToGalleryButton } from "@/components/BackToGalleryButton";
import { InquiryForm } from "@/components/InquiryForm";
import { LiquidHeartButton } from "@/components/LiquidHeartButton";
import { PhotographViewTracker } from "@/components/PhotographViewTracker";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import {
  AVAILABILITY_META,
  formatDimensions,
  formatPrice,
} from "@/lib/format";
import { getArtworkHref, isPhotographyArtwork } from "@/lib/categories";
import { getSiteUrl } from "@/lib/env";
import { getLikedPaintingIds } from "@/lib/likes";
import {
  getPaintingBySlugOrId,
  listPaintings,
  protectPublicPainting,
} from "@/lib/paintings";
import { getArtistProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { painting } = await getPaintingBySlugOrId(slug);
  if (!painting) {
    return { title: "Artwork Not Found" };
  }
  const isPhoto = isPhotographyArtwork(painting);
  const description =
    painting.description ||
    (isPhoto
      ? `${painting.title} (${painting.year}) — ${painting.medium}.`
      : `${painting.title} (${painting.year}) — ${painting.medium}, ${formatDimensions(painting.dimensions)}.`);
  return {
    title: painting.title,
    description,
    alternates: {
      canonical: `/paintings/${painting.slug}`,
    },
    openGraph: {
      type: "article",
      title: painting.title,
      description,
      images: [painting.imageUrl],
    },
    twitter: {
      card: "summary_large_image",
      title: painting.title,
      description,
      images: [painting.imageUrl],
    },
  };
}

export default async function PaintingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cookieStore = await cookies();
  const visitorId = cookieStore.get("nra_vid")?.value?.trim();

  const [{ painting: rawPainting }, { paintings }, profile, likedIds] =
    await Promise.all([
      getPaintingBySlugOrId(slug),
      listPaintings({ includeUnpublished: false }),
      getArtistProfile(),
      getLikedPaintingIds(visitorId).catch(() => [] as string[]),
    ]);

  if (!rawPainting) {
    notFound();
  }

  if (isPhotographyArtwork(rawPainting)) {
    redirect(`/photographs/${rawPainting.slug}`);
  }

  const painting = protectPublicPainting(rawPainting);
  const initialLiked = likedIds.includes(painting.id);

  const isPhoto = isPhotographyArtwork(painting);
  const availability = AVAILABILITY_META[painting.availability];
  const related = paintings
    .filter((item) => item.id !== painting.id && item.series === painting.series)
    .slice(0, 3);

  const siteUrl = getSiteUrl();
  const artworkUrl = `${siteUrl}/paintings/${painting.slug}`;
  const imageUrl = painting.imageUrl.startsWith("http")
    ? painting.imageUrl
    : `${siteUrl}${painting.imageUrl}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: painting.title,
    url: artworkUrl,
    image: imageUrl,
    artMedium: painting.medium,
    artform: painting.medium.toLowerCase() === "photography" ? "Photography" : "Painting",
    dateCreated: String(painting.year),
    description: painting.description || undefined,
    creator: {
      "@type": "Person",
      name: profile.artistName,
    },
    ...(painting.price !== null
      ? {
          offers: {
            "@type": "Offer",
            price: painting.price,
            priceCurrency: painting.currency,
            availability:
              painting.availability === "available"
                ? "https://schema.org/InStock"
                : "https://schema.org/SoldOut",
          },
        }
      : {}),
  };

  return (
    <div className="flex min-h-screen flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PhotographViewTracker painting={painting} />
      <SiteHeader artistName={profile.artistName} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 pb-24 pt-10 lg:px-10">
        <BackToGalleryButton />

        <div className="mt-8 grid items-start gap-12 lg:grid-cols-12">
          {/* Framed Artwork */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-border bg-surface-elevated p-5 shadow-[0_24px_60px_rgba(26,24,22,0.06)] sm:p-8">
              <div
                className="relative w-full overflow-hidden rounded-lg bg-surface"
                style={{
                  aspectRatio: `${painting.imageWidth} / ${painting.imageHeight}`,
                }}
              >
                <Image
                  src={painting.imageUrl}
                  alt={painting.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-contain"
                />
              </div>
            </div>
          </div>

          {/* Provenance & Details */}
          <div className="space-y-8 lg:col-span-5">
            <div className="space-y-3 border-b border-border pb-6">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">
                {painting.series} &middot; {painting.year}
              </p>
              <h1 className="font-serif text-4xl font-medium leading-tight text-foreground sm:text-5xl">
                {painting.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-medium ${availability.badgeClass}`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${availability.dotClass}`}
                  />
                  {availability.label}
                </span>
                <span className="font-serif text-2xl font-medium text-foreground">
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

            <dl className="grid grid-cols-2 gap-y-4 border-b border-border pb-6 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-muted">
                  Medium
                </dt>
                <dd className="mt-1 font-medium text-foreground">
                  {painting.medium}
                </dd>
              </div>
              {!isPhoto && (
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-muted">
                    Dimensions
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {formatDimensions(painting.dimensions)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-muted">
                  Series
                </dt>
                <dd className="mt-1 font-medium text-foreground">
                  {painting.series}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-[0.14em] text-muted">
                  Year
                </dt>
                <dd className="mt-1 font-medium text-foreground">
                  {painting.year}
                </dd>
              </div>
            </dl>

            {painting.description && (
              <div className="space-y-2">
                <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-muted">
                  Artist Notes
                </h2>
                <p className="text-sm leading-relaxed text-foreground/90">
                  {painting.description}
                </p>
              </div>
            )}

            {painting.tags && painting.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {painting.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/?q=${encodeURIComponent(tag)}#catalogue`}
                    className="rounded-full border border-border bg-surface/60 px-3 py-1 text-xs font-medium text-muted transition-colors hover:border-foreground hover:text-foreground"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}

            <div className="rounded-2xl border border-border bg-surface/50 p-4 text-xs text-muted">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>
                  {isPhoto
                    ? `Original photograph by ${profile.artistName}.`
                    : `Signed by ${profile.artistName} with Certificate of Authenticity.`}
                </span>
              </div>
            </div>

            <div
              id="inquire"
              className="rounded-2xl border border-border bg-surface/35 p-6"
            >
              <h2 className="font-serif text-2xl font-medium text-foreground">
                Inquire about this work
              </h2>
              <p className="mb-5 mt-1 text-xs text-muted">
                Request viewing room photos, framing guidance, or acquisition
                details.
              </p>
              <InquiryForm
                paintingId={painting.id}
                paintingTitle={painting.title}
                compact
              />
            </div>
          </div>
        </div>

        {/* Related works */}
        {related.length > 0 && (
          <section className="mt-20 border-t border-border pt-12">
            <h2 className="font-serif text-3xl font-medium text-foreground">
              More from {painting.series}
            </h2>
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={getArtworkHref(item)}
                  className="group rounded-2xl border border-border bg-surface-elevated p-3.5 transition-shadow hover:shadow-md"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-surface">
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      sizes="(max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="px-1 pt-3">
                    <h3 className="font-serif text-xl font-medium text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-xs text-muted">
                      {item.medium} &middot; {item.year}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <SiteFooter profile={profile} />
    </div>
  );
}
