import type { MetadataRoute } from "next";
import { getArtworkHref } from "@/lib/categories";
import { getSiteUrl } from "@/lib/env";
import { listPaintings } from "@/lib/paintings";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/inquire`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  try {
    const { paintings } = await listPaintings({ includeUnpublished: false });
    const artworkRoutes: MetadataRoute.Sitemap = paintings.map((painting) => {
      const imageUrl = painting.imageUrl.startsWith("http")
        ? painting.imageUrl
        : `${baseUrl}${painting.imageUrl}`;

      return {
        url: `${baseUrl}${getArtworkHref(painting)}`,
        lastModified: new Date(painting.updatedAt || painting.createdAt),
        changeFrequency: "monthly",
        priority: painting.featured ? 0.9 : 0.8,
        images: [imageUrl],
      };
    });

    return [...staticRoutes, ...artworkRoutes];
  } catch {
    return staticRoutes;
  }
}
