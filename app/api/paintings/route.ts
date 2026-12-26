import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getStudioAuth } from "@/lib/auth";
import { isMongoConfigured } from "@/lib/env";
import { createPainting, listPaintings } from "@/lib/paintings";
import type { AvailabilityStatus, PaintingInput } from "@/lib/types";

const VALID_AVAILABILITY = new Set<AvailabilityStatus>([
  "available",
  "sold",
  "reserved",
  "not_for_sale",
]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");

  let includeUnpublished = false;
  if (scope === "studio") {
    const auth = await getStudioAuth();
    if (!auth.authorized) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    includeUnpublished = true;
  }

  try {
    const result = await listPaintings({ includeUnpublished });
    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/paintings failed:", err);
    return NextResponse.json(
      { error: "Failed to load paintings from MongoDB." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await getStudioAuth();
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "Unauthorized. Please sign in to post paintings." },
      { status: 401 }
    );
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      {
        error:
          "MongoDB is not configured. Add MONGODB_URI to .env.local before saving paintings.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as Partial<PaintingInput>;

    if (!body.title?.trim() || !body.medium?.trim() || !body.imageUrl?.trim()) {
      return NextResponse.json(
        { error: "Title, medium, and painting image are required." },
        { status: 400 }
      );
    }

    const availability =
      body.availability && VALID_AVAILABILITY.has(body.availability)
        ? body.availability
        : "available";

    const parsedPrice =
      body.price !== null &&
      body.price !== undefined &&
      String(body.price).trim() !== ""
        ? Number(body.price)
        : null;

    if (parsedPrice !== null && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      return NextResponse.json(
        { error: "Price must be a non-negative number." },
        { status: 400 }
      );
    }

    const width = Number(body.dimensions?.width ?? 24);
    const height = Number(body.dimensions?.height ?? 30);
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      return NextResponse.json(
        { error: "Dimensions must be positive numbers." },
        { status: 400 }
      );
    }

    const painting = await createPainting({
      title: body.title,
      year: Number(body.year) || new Date().getFullYear(),
      medium: body.medium,
      series: body.series || "Standalone",
      dimensions: {
        width,
        height,
        unit: body.dimensions?.unit === "cm" ? "cm" : "in",
      },
      price: parsedPrice,
      currency: body.currency || "USD",
      availability,
      description: body.description || "",
      imageUrl: body.imageUrl,
      imagePathname: body.imagePathname || "",
      imageWidth: Number(body.imageWidth) || 1200,
      imageHeight: Number(body.imageHeight) || 1500,
      featured: Boolean(body.featured),
      published: body.published !== false,
      sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : 0,
      tags: Array.isArray(body.tags) ? body.tags : [],
    });

    revalidateTag("paintings", "max");
    revalidatePath("/");
    revalidatePath("/studio");

    return NextResponse.json({ painting }, { status: 201 });
  } catch (err) {
    console.error("POST /api/paintings failed:", err);
    return NextResponse.json(
      { error: "Failed to save painting in MongoDB." },
      { status: 500 }
    );
  }
}
