import { GalleryShowcase } from "@/components/GalleryShowcase";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { listPaintings } from "@/lib/paintings";
import { getArtistProfile } from "@/lib/profile";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ paintings, usingSampleData }, profile] = await Promise.all([
    listPaintings({ includeUnpublished: false }),
    getArtistProfile(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader artistName={profile.artistName} />
      <main className="flex-1">
        <GalleryShowcase
          paintings={paintings}
          profile={profile}
          usingSampleData={usingSampleData}
        />
      </main>
      <SiteFooter profile={profile} />
    </div>
  );
}
