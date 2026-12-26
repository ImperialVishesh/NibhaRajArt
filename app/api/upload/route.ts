import { del, put } from "@vercel/blob";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { getStudioAuth } from "@/lib/auth";
import { isBlobConfigured } from "@/lib/env";
import { isVercelBlobUrl, slugifyTitle } from "@/lib/paintings";

export const runtime = "nodejs";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "avif"]);

const FORMAT_META: Record<string, { ext: string; mime: string }> = {
  jpeg: { ext: "jpg", mime: "image/jpeg" },
  png: { ext: "png", mime: "image/png" },
  webp: { ext: "webp", mime: "image/webp" },
  avif: { ext: "avif", mime: "image/avif" },
};

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export async function POST(request: Request) {
  const auth = await getStudioAuth();
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "Unauthorized. Please sign in to the studio." },
      { status: 401 }
    );
  }

  if (!isBlobConfigured()) {
    return NextResponse.json(
      {
        error:
          "Vercel Blob is not configured. Set BLOB_READ_WRITE_TOKEN in .env.local.",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          error:
            "Unsupported image format. Please upload JPEG, PNG, WebP, or AVIF.",
        },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 25 MB." },
        { status: 400 }
      );
    }

    const rawExtension = file.name.split(".").pop()?.toLowerCase() || "";
    if (!ALLOWED_EXTENSIONS.has(rawExtension)) {
      return NextResponse.json(
        {
          error:
            "Invalid file extension. Allowed: .jpg, .jpeg, .png, .webp, .avif.",
        },
        { status: 400 }
      );
    }

    // Verify actual image magic bytes/structure via sharp
    const buffer = Buffer.from(await file.arrayBuffer());
    let detectedFormat: string | undefined;
    try {
      const meta = await sharp(buffer).metadata();
      detectedFormat = meta.format;
    } catch {
      return NextResponse.json(
        { error: "Uploaded file is not a valid image." },
        { status: 400 }
      );
    }

    const verified = detectedFormat ? FORMAT_META[detectedFormat] : undefined;
    if (!verified) {
      return NextResponse.json(
        {
          error:
            "Unsupported image contents. Allowed formats: JPEG, PNG, WebP, AVIF.",
        },
        { status: 400 }
      );
    }

    const baseName = slugifyTitle(file.name.replace(/\.[^/.]+$/, ""));
    const pathname = `paintings/${Date.now()}-${baseName}.${verified.ext}`;

    const blob = await put(pathname, buffer, {
      access: "public",
      addRandomSuffix: true,
      contentType: verified.mime,
      multipart: true,
    });

    return NextResponse.json({
      url: blob.url,
      pathname: blob.pathname,
      contentType: blob.contentType,
    });
  } catch (err) {
    console.error("Vercel Blob upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload image to Vercel Blob." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await getStudioAuth();
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isBlobConfigured()) {
    return NextResponse.json(
      { error: "Vercel Blob is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as { url?: unknown };
    if (typeof body.url !== "string" || !isVercelBlobUrl(body.url)) {
      return NextResponse.json(
        { error: "Invalid Vercel Blob URL." },
        { status: 400 }
      );
    }

    await del(body.url);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("Vercel Blob delete error:", err);
    return NextResponse.json(
      { error: "Failed to delete blob." },
      { status: 500 }
    );
  }
}
