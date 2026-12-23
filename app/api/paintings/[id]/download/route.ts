import { NextRequest, NextResponse } from "next/server";
import { getStudioAuth } from "@/lib/auth";
import { getPaintingBySlugOrId, isVercelBlobUrl } from "@/lib/paintings";

export const runtime = "nodejs";

function inferExtension(contentType: string, sourceUrl: string): string {
  const ct = contentType.toLowerCase();
  if (ct.includes("png")) return "png";
  if (ct.includes("webp")) return "webp";
  if (ct.includes("avif")) return "avif";
  if (ct.includes("jpeg") || ct.includes("jpg")) return "jpg";

  const cleanPath = sourceUrl.split("?")[0].toLowerCase();
  const match = cleanPath.match(/\.(jpg|jpeg|png|webp|avif)$/);
  return match ? match[1] : "jpg";
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getStudioAuth();
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { painting } = await getPaintingBySlugOrId(id, {
    includeUnpublished: true,
  });

  if (!painting?.imageUrl) {
    return NextResponse.json({ error: "Artwork not found." }, { status: 404 });
  }

  let upstream: Response;
  if (painting.imageUrl.startsWith("http")) {
    if (!isVercelBlobUrl(painting.imageUrl)) {
      return NextResponse.json(
        { error: "Unsupported image host." },
        { status: 403 }
      );
    }
    upstream = await fetch(painting.imageUrl, { cache: "no-store" });
  } else {
    const localUrl = new URL(painting.imageUrl, request.nextUrl.origin);
    upstream = await fetch(localUrl, { cache: "no-store" });
  }

  if (!upstream.ok) {
    return NextResponse.json(
      { error: "Unable to fetch original artwork." },
      { status: 502 }
    );
  }

  const contentType =
    upstream.headers.get("content-type") || "application/octet-stream";
  const ext = inferExtension(contentType, painting.imageUrl);
  const safeSlug = (painting.slug || "artwork").replace(/[^a-z0-9-_]/gi, "-");
  const buffer = await upstream.arrayBuffer();

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${safeSlug}-original.${ext}"`,
      "Cache-Control": "no-store",
    },
  });
}
