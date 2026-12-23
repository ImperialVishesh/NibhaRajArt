import type { Painting } from "./types";

type ArtworkCategoryFields = Pick<Painting, "medium" | "series">;

export function isPaintingArtwork(artwork: ArtworkCategoryFields): boolean {
  const m = artwork.medium.toLowerCase();
  return (
    m.includes("oil") ||
    m.includes("acrylic") ||
    m.includes("watercolor") ||
    m.includes("gouache") ||
    m.includes("mixed media") ||
    m.includes("canvas") ||
    m.includes("linen")
  );
}

export function isDrawingArtwork(artwork: ArtworkCategoryFields): boolean {
  const m = artwork.medium.toLowerCase();
  const s = artwork.series.toLowerCase();
  return (
    m.includes("draw") ||
    m.includes("pencil") ||
    m.includes("graphite") ||
    m.includes("charcoal") ||
    m.includes("ink") ||
    m.includes("pastel") ||
    m.includes("sketch") ||
    s.includes("draw")
  );
}

export type ArtworkCategory = "Paintings" | "Drawings" | "Photography" | "Other";

export function isPhotographyArtwork(artwork: ArtworkCategoryFields): boolean {
  const m = artwork.medium.toLowerCase();
  const s = artwork.series.toLowerCase();
  return m.includes("photo") || s.includes("photo");
}

export function getArtworkCategory(artwork: ArtworkCategoryFields): ArtworkCategory {
  if (isPhotographyArtwork(artwork)) return "Photography";
  if (isDrawingArtwork(artwork)) return "Drawings";
  if (isPaintingArtwork(artwork)) return "Paintings";
  return "Other";
}

export function getArtworkHref(
  artwork: ArtworkCategoryFields & { slug: string }
): string {
  return isPhotographyArtwork(artwork)
    ? `/photographs/${artwork.slug}`
    : `/paintings/${artwork.slug}`;
}
