import { del, put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { getStudioAuth } from "@/lib/auth";
import { isBlobConfigured } from "@/lib/env";
import { isVercelBlobUrl, slugifyTitle } from "@/lib/paintings";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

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

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Image exceeds the 25 MB upload limit." },
        { status: 400 }
      );
    }

    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const baseName = slugifyTitle(file.name.replace(/\.[^/.]+$/, ""));
    const pathname = `paintings/${Date.now()}-${baseName}.${extension}`;

    const blob = await put(pathname, file, {
      access: "public",
      addRandomSuffix: true,
      contentType: file.type,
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
    const body = (await request.json()) as { url?: string };
    if (!body.url || !isVercelBlobUrl(body.url)) {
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
