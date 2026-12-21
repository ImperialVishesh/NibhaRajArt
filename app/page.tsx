import { cookies } from "next/headers";
import {
  GalleryShowcase,
  type InitialGalleryFilters,
} from "@/components/GalleryShowcase";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getStudioAuth } from "@/lib/auth";
import { getRecentCutoffMs } from "@/lib/format";
import { getLikedPaintingIds } from "@/lib/likes";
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
  const cookieStore = await cookies();
  const visitorId = cookieStore.get("nra_vid")?.value?.trim();

  const [
    resolvedParams,
    { paintings, usingSampleData },
    profile,
    auth,
    initialLikedIds,
  ] = await Promise.all([
    searchParams,
    listPaintings({ includeUnpublished: false }),
    getArtistProfile(),
    getStudioAuth(),
    getLikedPaintingIds(visitorId).catch(() => [] as string[]),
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

  const sortParam = firstParam(resolvedParams.sort);
  const mediumParam = firstParam(resolvedParams.medium);
  const seriesParam = firstParam(resolvedParams.series);

  let activeSection: string | undefined;
  if (sortParam === "newest") {
    activeSection = "new-arrival";
  } else if (
    mediumParam === "paintings" ||
    mediumParam === "drawings" ||
    mediumParam === "photography"
  ) {
    activeSection = mediumParam;
  } else if (seriesParam === "Commissions") {
    activeSection = "commissions";
  }

  const initialFilters: InitialGalleryFilters = {
    series: seriesParam,
    medium: mediumParam,
    availability: firstParam(resolvedParams.availability),
    maxPrice: maxPriceRaw ? Number(maxPriceRaw) : null,
    minPrice: minPriceRaw ? Number(minPriceRaw) : null,
    featuredOnly: firstParam(resolvedParams.featured) === "true",
    sort: sortParam,
    q: firstParam(resolvedParams.q),
  };

  const referenceNowMs = getRecentCutoffMs(0);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        artistName={profile.artistName}
        activeSection={activeSection}
        seriesList={seriesList.length > 0 ? seriesList : undefined}
        previewImages={previewImages}
      />
      <main className="flex-1">
        <GalleryShowcase
          paintings={paintings}
          profile={profile}
          usingSampleData={usingSampleData}
          initialFilters={initialFilters}
          isAdmin={auth.authorized}
          referenceNowMs={referenceNowMs}
          initialLikedIds={initialLikedIds}
        />
      </main>
      <SiteFooter profile={profile} />
    </div>
  );
}
