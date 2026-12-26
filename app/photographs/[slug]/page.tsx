import { cookies } from "next/headers";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { BackToGalleryButton } from "@/components/BackToGalleryButton";
import { DslrPhotoViewer } from "@/components/DslrPhotoViewer";
import { InquiryForm } from "@/components/InquiryForm";
import { PhotographViewTracker } from "@/components/PhotographViewTracker";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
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
    return { title: "Photograph Not Found" };
  }

  const description =
    painting.description ||
    `${painting.title} (${painting.year}) — ${painting.series} photography by Nibha Raj.`;

  return {
    title: painting.title,
    description,
    alternates: {
      canonical: `/photographs/${painting.slug}`,
    },
    openGraph: {
      title: `${painting.title} | Nibha Raj Photography`,
      description,
      type: "article",
      images: [
        {
          url: painting.imageUrl,
          width: painting.imageWidth,
          height: painting.imageHeight,
          alt: painting.title,
        },
      ],
    },
  };
}

export default async function PhotographDetailPage({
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

  if (!isPhotographyArtwork(rawPainting)) {
    redirect(`/paintings/${rawPainting.slug}`);
  }

  const painting = protectPublicPainting(rawPainting);
  const initialLiked = likedIds.includes(painting.id);

  const allPhotos = paintings.filter((item) => isPhotographyArtwork(item));
  const currentPhotoIndex = allPhotos.findIndex(
    (item) => item.id === painting.id
  );
  const prevSlug =
    allPhotos.length > 1 && currentPhotoIndex !== -1
      ? allPhotos[(currentPhotoIndex - 1 + allPhotos.length) % allPhotos.length]
          .slug
      : null;
  const nextSlug =
    allPhotos.length > 1 && currentPhotoIndex !== -1
      ? allPhotos[(currentPhotoIndex + 1) % allPhotos.length].slug
      : null;

  const related = allPhotos
    .filter(
      (item) => item.id !== painting.id && item.series === painting.series
    )
    .slice(0, 3);

  const siteUrl = getSiteUrl();
  const artworkUrl = `${siteUrl}/photographs/${painting.slug}`;
  const imageUrl = painting.imageUrl.startsWith("http")
    ? painting.imageUrl
    : `${siteUrl}${painting.imageUrl}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Photograph",
    name: painting.title,
    url: artworkUrl,
    image: imageUrl,
    dateCreated: String(painting.year),
    creator: {
      "@type": "Person",
      name: profile.artistName,
    },
    description: painting.description || undefined,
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
      <SiteHeader artistName={profile.artistName} activeSection="photography" />

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 pb-20 pt-8 lg:px-10">
        <div className="mb-6">
          <BackToGalleryButton />
        </div>

        <DslrPhotoViewer
          painting={painting}
          prevSlug={prevSlug}
          nextSlug={nextSlug}
          initialLiked={initialLiked}
        />

        {/* Story, Tags & Collector Inquiry */}
        <section
          id="photograph-details"
          className="mt-14 grid scroll-mt-24 gap-12 lg:grid-cols-12 lg:items-start"
        >
          <div className="space-y-6 lg:col-span-6">
            <div className="space-y-2">
              <h2 className="text-xs font-medium uppercase tracking-[0.18em] text-muted">
                About This Photograph
              </h2>
              <p className="font-serif text-2xl leading-[1.4] text-foreground sm:text-3xl">
                {painting.description ||
                  `"${painting.title}" (${painting.year}) — captured in the ${painting.series} series by ${profile.artistName}.`}
              </p>
            </div>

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
                  Original photograph by {profile.artistName}.
                </span>
              </div>
            </div>
          </div>

          <div
            id="inquire"
            className="rounded-2xl border border-border bg-surface/35 p-6 lg:col-span-6"
          >
            <h2 className="font-serif text-2xl font-medium text-foreground">
              Inquire about this photograph
            </h2>
            <p className="mb-5 mt-1 text-xs text-muted">
              Request print availability or licensing details.
            </p>
            <InquiryForm
              paintingId={painting.id}
              paintingTitle={painting.title}
              compact
            />
          </div>
        </section>

        {/* Related Photographs */}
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
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface">
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      sizes="(max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <p className="mt-3 font-serif text-xl font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="text-xs text-muted">
                    {item.series} &middot; {item.year}
                  </p>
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
