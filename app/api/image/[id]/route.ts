import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { getPaintingBySlugOrId, isVercelBlobUrl } from "@/lib/paintings";

export const runtime = "nodejs";

const MAX_WEB_DIMENSION = 1200;
const MIN_WEB_DIMENSION = 320;
const WEB_QUALITY = 50;

function isBlockedDirectRequest(request: NextRequest): boolean {
  const fetchDest = request.headers.get("sec-fetch-dest")?.toLowerCase();
  const fetchMode = request.headers.get("sec-fetch-mode")?.toLowerCase();
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();

  // Block opening the image URL directly in a browser tab
  if (fetchDest === "document" || fetchMode === "navigate") {
    return true;
  }

  // Block cross-site hotlinking when the browser sends Sec-Fetch-Site
  if (fetchSite && fetchSite !== "same-origin") {
    return true;
  }

  // Block mismatched Referer hosts when present
  const referer = request.headers.get("referer");
  const requestHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (referer && requestHost) {
    try {
      const refererHost = new URL(referer).host;
      if (refererHost !== requestHost) {
        return true;
      }
    } catch {
      return true;
    }
  }

  return false;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (isBlockedDirectRequest(request)) {
    return new NextResponse("Direct image access is restricted.", {
      status: 403,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const { id } = await context.params;
  if (!id || id.length > 120) {
    return new NextResponse("Invalid artwork id.", { status: 400 });
  }

  const { painting } = await getPaintingBySlugOrId(id, {
    includeUnpublished: false,
  });

  if (!painting?.imageUrl) {
    return new NextResponse("Artwork not found.", { status: 404 });
  }

  // Fetch original from Vercel Blob (or local public sample path) on the server only
  let sourceBuffer: Buffer;
  if (painting.imageUrl.startsWith("http")) {
    if (!isVercelBlobUrl(painting.imageUrl)) {
      return new NextResponse("Unsupported image host.", { status: 403 });
    }
    const upstream = await fetch(painting.imageUrl, { cache: "force-cache" });
    if (!upstream.ok) {
      return new NextResponse("Unable to load artwork image.", { status: 502 });
    }
    sourceBuffer = Buffer.from(await upstream.arrayBuffer());
  } else {
    const localUrl = new URL(painting.imageUrl, request.nextUrl.origin);
    const upstream = await fetch(localUrl);
    if (!upstream.ok) {
      return new NextResponse("Unable to load artwork image.", { status: 502 });
    }
    sourceBuffer = Buffer.from(await upstream.arrayBuffer());
  }

  const rotated = sharp(sourceBuffer).rotate();
  const metadata = await rotated.metadata();
  const origWidth = metadata.width ?? MAX_WEB_DIMENSION;
  const origHeight = metadata.height ?? MAX_WEB_DIMENSION;

  // Never serve original print-resolution: cap at <=50% of original dimensions and <=1200px
  const targetWidth = Math.min(
    MAX_WEB_DIMENSION,
    Math.max(MIN_WEB_DIMENSION, Math.round(origWidth * 0.5))
  );
  const targetHeight = Math.min(
    MAX_WEB_DIMENSION,
    Math.max(MIN_WEB_DIMENSION, Math.round(origHeight * 0.5))
  );

  const outputBuffer = await rotated
    .resize({
      width: targetWidth,
      height: targetHeight,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: WEB_QUALITY })
    .toBuffer();

  return new NextResponse(new Uint8Array(outputBuffer), {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Cache-Control": "private, max-age=604800, immutable",
    },
  });
}
