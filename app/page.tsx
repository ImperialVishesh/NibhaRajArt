import {
  GalleryShowcase,
  type InitialGalleryFilters,
} from "@/components/GalleryShowcase";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { listPaintings } from "@/lib/paintings";
import { getArtistProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

function firstParam(
  value: string | string[] | undefined
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [resolvedParams, { paintings, usingSampleData }, profile] =
    await Promise.all([
      searchParams,
      listPaintings({ includeUnpublished: false }),
      getArtistProfile(),
    ]);

  const seriesList = Array.from(
    new Set(paintings.map((p) => p.series).filter(Boolean))
  );
  const previewImages = paintings.slice(0, 4).map((p) => ({
    title: p.title,
    imageUrl: p.imageUrl,
    slug: p.slug,
  }));

  const maxPriceRaw = firstParam(resolvedParams.maxPrice);
  const minPriceRaw = firstParam(resolvedParams.minPrice);

  const initialFilters: InitialGalleryFilters = {
    series: firstParam(resolvedParams.series),
    medium: firstParam(resolvedParams.medium),
    availability: firstParam(resolvedParams.availability),
    maxPrice: maxPriceRaw ? Number(maxPriceRaw) : null,
    minPrice: minPriceRaw ? Number(minPriceRaw) : null,
    featuredOnly: firstParam(resolvedParams.featured) === "true",
    q: firstParam(resolvedParams.q),
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        artistName={profile.artistName}
        seriesList={seriesList.length > 0 ? seriesList : undefined}
        previewImages={previewImages}
      />
      <main className="flex-1">
        <GalleryShowcase
          paintings={paintings}
          profile={profile}
          usingSampleData={usingSampleData}
          initialFilters={initialFilters}
        />
      </main>
      <SiteFooter profile={profile} />
    </div>
  );
}
