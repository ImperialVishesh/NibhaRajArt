import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getStudioAuth } from "@/lib/auth";
import { isMongoConfigured } from "@/lib/env";
import {
  deletePainting,
  getPaintingBySlugOrId,
  updatePainting,
} from "@/lib/paintings";
import type { PaintingInput } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const auth = await getStudioAuth();
    const { painting } = await getPaintingBySlugOrId(id, {
      includeUnpublished: auth.authorized,
    });

    if (!painting) {
      return NextResponse.json({ error: "Painting not found." }, { status: 404 });
    }

    return NextResponse.json({ painting });
  } catch (err) {
    console.error("GET /api/paintings/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to fetch painting." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getStudioAuth();
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;

  try {
    const body = (await request.json()) as Partial<PaintingInput>;
    const updated = await updatePainting(id, body);

    if (!updated) {
      return NextResponse.json(
        { error: "Painting not found." },
        { status: 404 }
      );
    }

    revalidateTag("paintings", "max");
    revalidatePath("/");
    revalidatePath("/studio");
    revalidatePath(`/paintings/${updated.slug}`);

    return NextResponse.json({ painting: updated });
  } catch (err) {
    console.error("PATCH /api/paintings/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to update painting." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await getStudioAuth();
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured." },
      { status: 503 }
    );
  }

  const { id } = await context.params;

  try {
    const deleted = await deletePainting(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Painting not found." },
        { status: 404 }
      );
    }

    revalidateTag("paintings", "max");
    revalidatePath("/");
    revalidatePath("/studio");

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/paintings/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to delete painting." },
      { status: 500 }
    );
  }
}
