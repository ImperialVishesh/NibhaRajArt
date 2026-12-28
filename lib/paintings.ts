import { del } from "@vercel/blob";
import { ObjectId, type Document, type WithId } from "mongodb";
import { unstable_cache } from "next/cache";
import { isBlobConfigured, isMongoConfigured } from "./env";
import { getDatabase } from "./mongodb";
import { SAMPLE_PAINTINGS } from "./sample-data";
import type {
  AvailabilityStatus,
  Painting,
  PaintingInput,
} from "./types";

interface PaintingDoc extends Document {
  _id: ObjectId;
  slug: string;
  title: string;
  year: number;
  medium: string;
  series: string;
  dimensions: {
    width: number;
    height: number;
    unit: "in" | "cm";
  };
  price: number | null;
  currency: string;
  availability: AvailabilityStatus;
  description: string;
  imageUrl: string;
  imagePathname: string;
  imageWidth: number;
  imageHeight: number;
  featured: boolean;
  featuredAt?: Date | null;
  published: boolean;
  sortOrder: number;
  likes?: number;
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export function normalizeTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const cleaned = item.trim().replace(/^#+/, "").toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    result.push(cleaned);
    if (result.length >= 15) break;
  }
  return result;
}

function serializePainting(doc: WithId<PaintingDoc>): Painting {
  return {
    id: doc._id.toHexString(),
    slug: doc.slug,
    title: doc.title,
    year: doc.year,
    medium: doc.medium,
    series: doc.series || "Standalone",
    dimensions: doc.dimensions ?? { width: 24, height: 30, unit: "in" },
    price: typeof doc.price === "number" ? doc.price : null,
    currency: doc.currency || "USD",
    availability: doc.availability || "available",
    description: doc.description || "",
    imageUrl: doc.imageUrl,
    imagePathname: doc.imagePathname || "",
    imageWidth: doc.imageWidth || 1000,
    imageHeight: doc.imageHeight || 1200,
    featured: Boolean(doc.featured),
    published: doc.published !== false,
    sortOrder: typeof doc.sortOrder === "number" ? doc.sortOrder : 0,
    likes: typeof doc.likes === "number" && doc.likes > 0 ? doc.likes : 0,
    tags: normalizeTags(doc.tags),
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : String(doc.createdAt),
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : String(doc.updatedAt),
  };
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "untitled-painting";
}

async function generateUniqueSlug(
  title: string,
  excludeId?: ObjectId
): Promise<string> {
  const db = await getDatabase();
  const collection = db.collection<PaintingDoc>("paintings");
  const baseSlug = slugifyTitle(title);
  let candidate = baseSlug;
  let counter = 2;

  while (true) {
    const existing = await collection.findOne({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    });
    if (!existing) return candidate;
    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
}

export function isVercelBlobUrl(url: string): boolean {
  return (
    url.includes(".blob.vercel-storage.com") ||
    url.includes(".public.blob.vercel-storage.com")
  );
}

async function safeDeleteBlob(url?: string): Promise<void> {
  if (!url || !isBlobConfigured() || !isVercelBlobUrl(url)) {
    return;
  }
  try {
    await del(url);
  } catch (err) {
    console.warn("Unable to delete Vercel Blob asset:", err);
  }
}

export interface PaintingsResult {
  paintings: Painting[];
  usingSampleData: boolean;
}

export function protectPublicPainting(painting: Painting): Painting {
  const version = painting.updatedAt
    ? encodeURIComponent(painting.updatedAt)
    : "2";
  return {
    ...painting,
    imageUrl: `/api/image/${encodeURIComponent(painting.id)}?v=${version}`,
  };
}

async function fetchPublicPaintingsFromDb(): Promise<Painting[]> {
  const db = await getDatabase();
  const docs = await db
    .collection<PaintingDoc>("paintings")
    .find({ published: true })
    .sort({ featured: -1, featuredAt: -1, createdAt: -1 })
    .toArray();

  return docs.map(serializePainting).map(protectPublicPainting);
}

const getCachedPublicPaintings = unstable_cache(
  fetchPublicPaintingsFromDb,
  ["public-paintings"],
  { tags: ["paintings"], revalidate: 300 }
);

const getCachedPublicImageUrlMap = unstable_cache(
  async (): Promise<Record<string, string>> => {
    const db = await getDatabase();
    const docs = await db
      .collection<PaintingDoc>("paintings")
      .find({ published: true }, { projection: { _id: 1, slug: 1, imageUrl: 1 } })
      .toArray();
    const map: Record<string, string> = {};
    for (const doc of docs) {
      map[doc._id.toHexString()] = doc.imageUrl;
      if (doc.slug) map[doc.slug] = doc.imageUrl;
    }
    return map;
  },
  ["public-painting-image-urls"],
  { tags: ["paintings"], revalidate: 300 }
);

export async function getCachedPublicImageUrl(
  slugOrId: string
): Promise<string | null> {
  if (!isMongoConfigured()) {
    const found = SAMPLE_PAINTINGS.find(
      (p) => (p.slug === slugOrId || p.id === slugOrId) && p.published
    );
    return found?.imageUrl ?? null;
  }

  const map = await getCachedPublicImageUrlMap();
  return map[slugOrId] ?? null;
}

export async function listPaintings(options?: {
  includeUnpublished?: boolean;
}): Promise<PaintingsResult> {
  if (!isMongoConfigured()) {
    const list = options?.includeUnpublished
      ? SAMPLE_PAINTINGS
      : SAMPLE_PAINTINGS.filter((p) => p.published).map(protectPublicPainting);
    return {
      paintings: list,
      usingSampleData: true,
    };
  }

  try {
    if (!options?.includeUnpublished) {
      const paintings = await getCachedPublicPaintings();
      const db = await getDatabase();
      const likeDocs = await db
        .collection<{ _id: ObjectId; likes?: number }>("paintings")
        .find({ published: true }, { projection: { likes: 1 } })
        .toArray();
      const likesMap = new Map<string, number>();
      for (const doc of likeDocs) {
        likesMap.set(
          doc._id.toHexString(),
          typeof doc.likes === "number" && doc.likes > 0 ? doc.likes : 0
        );
      }
      return {
        paintings: paintings.map((p) => ({
          ...p,
          likes: likesMap.get(p.id) ?? p.likes ?? 0,
        })),
        usingSampleData: false,
      };
    }

    const db = await getDatabase();
    const docs = await db
      .collection<PaintingDoc>("paintings")
      .find({})
      .sort({ featured: -1, featuredAt: -1, createdAt: -1 })
      .toArray();

    return {
      paintings: docs.map(serializePainting),
      usingSampleData: false,
    };
  } catch (err) {
    console.error("MongoDB listPaintings error:", err);
    throw err;
  }
}

export async function getPaintingBySlugOrId(
  slugOrId: string,
  options?: { includeUnpublished?: boolean }
): Promise<{ painting: Painting | null; usingSampleData: boolean }> {
  if (!isMongoConfigured()) {
    const found = SAMPLE_PAINTINGS.find(
      (p) =>
        (p.slug === slugOrId || p.id === slugOrId) &&
        (options?.includeUnpublished || p.published)
    );
    return { painting: found ?? null, usingSampleData: true };
  }

  const db = await getDatabase();
  const collection = db.collection<PaintingDoc>("paintings");
  const publishFilter = options?.includeUnpublished ? {} : { published: true };

  let doc: WithId<PaintingDoc> | null = null;
  if (ObjectId.isValid(slugOrId)) {
    doc = await collection.findOne({
      _id: new ObjectId(slugOrId),
      ...publishFilter,
    });
  }
  if (!doc) {
    doc = await collection.findOne({ slug: slugOrId, ...publishFilter });
  }

  return {
    painting: doc ? serializePainting(doc) : null,
    usingSampleData: false,
  };
}

export async function createPainting(input: PaintingInput): Promise<Painting> {
  const db = await getDatabase();
  const collection = db.collection<PaintingDoc>("paintings");
  const slug = await generateUniqueSlug(input.title);
  const now = new Date();

  const docToInsert: Omit<PaintingDoc, "_id"> = {
    slug,
    title: input.title.trim(),
    year: Number(input.year) || now.getFullYear(),
    medium: input.medium.trim(),
    series: input.series.trim() || "Standalone",
    dimensions: {
      width: Number(input.dimensions.width) || 24,
      height: Number(input.dimensions.height) || 30,
      unit: input.dimensions.unit === "cm" ? "cm" : "in",
    },
    price:
      input.price !== null && input.price !== undefined && !Number.isNaN(Number(input.price))
        ? Number(input.price)
        : null,
    currency: (input.currency || "USD").trim().toUpperCase(),
    availability: input.availability || "available",
    description: input.description?.trim() || "",
    imageUrl: input.imageUrl.trim(),
    imagePathname: input.imagePathname?.trim() || "",
    imageWidth: Number(input.imageWidth) || 1200,
    imageHeight: Number(input.imageHeight) || 1500,
    featured: Boolean(input.featured),
    featuredAt: input.featured ? now : null,
    published: input.published !== false,
    sortOrder: typeof input.sortOrder === "number" ? input.sortOrder : 0,
    tags: normalizeTags(input.tags),
    createdAt: now,
    updatedAt: now,
  };

  const result = await collection.insertOne(docToInsert as PaintingDoc);
  return serializePainting({
    _id: result.insertedId,
    ...docToInsert,
  } as WithId<PaintingDoc>);
}

export async function updatePainting(
  id: string,
  updates: Partial<PaintingInput>
): Promise<Painting | null> {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const db = await getDatabase();
  const collection = db.collection<PaintingDoc>("paintings");
  const objectId = new ObjectId(id);

  const existing = await collection.findOne({ _id: objectId });
  if (!existing) {
    return null;
  }

  const nextFields: Partial<PaintingDoc> = {
    updatedAt: new Date(),
  };

  if (typeof updates.title === "string" && updates.title.trim()) {
    nextFields.title = updates.title.trim();
    if (updates.title.trim() !== existing.title) {
      nextFields.slug = await generateUniqueSlug(updates.title, objectId);
    }
  }
  if (updates.year !== undefined) {
    nextFields.year = Number(updates.year) || existing.year;
  }
  if (typeof updates.medium === "string") {
    nextFields.medium = updates.medium.trim();
  }
  if (typeof updates.series === "string") {
    nextFields.series = updates.series.trim() || "Standalone";
  }
  if (updates.dimensions) {
    nextFields.dimensions = {
      width: Number(updates.dimensions.width) || existing.dimensions.width,
      height: Number(updates.dimensions.height) || existing.dimensions.height,
      unit: updates.dimensions.unit === "cm" ? "cm" : "in",
    };
  }
  if (updates.price !== undefined) {
    nextFields.price =
      updates.price === null || Number.isNaN(Number(updates.price))
        ? null
        : Number(updates.price);
  }
  if (typeof updates.currency === "string" && updates.currency.trim()) {
    nextFields.currency = updates.currency.trim().toUpperCase();
  }
  if (updates.availability) {
    nextFields.availability = updates.availability;
  }
  if (typeof updates.description === "string") {
    nextFields.description = updates.description.trim();
  }
  if (typeof updates.featured === "boolean") {
    nextFields.featured = updates.featured;
    if (updates.featured && !existing.featured) {
      nextFields.featuredAt = new Date();
    } else if (!updates.featured) {
      nextFields.featuredAt = null;
    }
  }
  if (typeof updates.published === "boolean") {
    nextFields.published = updates.published;
  }
  if (typeof updates.sortOrder === "number") {
    nextFields.sortOrder = updates.sortOrder;
  }
  if (Array.isArray(updates.tags)) {
    nextFields.tags = normalizeTags(updates.tags);
  }
  if (typeof updates.imageWidth === "number" && updates.imageWidth > 0) {
    nextFields.imageWidth = updates.imageWidth;
  }
  if (typeof updates.imageHeight === "number" && updates.imageHeight > 0) {
    nextFields.imageHeight = updates.imageHeight;
  }
  if (
    typeof updates.imageUrl === "string" &&
    updates.imageUrl.trim() &&
    updates.imageUrl.trim() !== existing.imageUrl
  ) {
    nextFields.imageUrl = updates.imageUrl.trim();
    nextFields.imagePathname = updates.imagePathname?.trim() || "";
    await safeDeleteBlob(existing.imageUrl);
  }

  const updated = await collection.findOneAndUpdate(
    { _id: objectId },
    { $set: nextFields },
    { returnDocument: "after" }
  );

  return updated ? serializePainting(updated) : null;
}

export async function deletePainting(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) {
    return false;
  }

  const db = await getDatabase();
  const collection = db.collection<PaintingDoc>("paintings");
  const objectId = new ObjectId(id);

  const deleted = await collection.findOneAndDelete({ _id: objectId });
  if (!deleted) {
    return false;
  }

  await safeDeleteBlob(deleted.imageUrl);
  return true;
}
