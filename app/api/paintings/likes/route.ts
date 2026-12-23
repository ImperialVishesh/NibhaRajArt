import { NextRequest, NextResponse } from "next/server";
import { isMongoConfigured } from "@/lib/env";
import { getLikedPaintingIds } from "@/lib/likes";
import { getDatabase } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      { likedIds: [], likesById: {} },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const visitorId = request.cookies.get("nra_vid")?.value?.trim();
  const db = await getDatabase();

  const [likedIds, docs] = await Promise.all([
    getLikedPaintingIds(visitorId).catch(() => [] as string[]),
    db
      .collection("paintings")
      .find({ published: true }, { projection: { likes: 1 } })
      .toArray(),
  ]);

  const likesById: Record<string, number> = {};
  for (const doc of docs) {
    likesById[doc._id.toHexString()] =
      typeof doc.likes === "number" && doc.likes > 0 ? doc.likes : 0;
  }

  return NextResponse.json(
    { likedIds, likesById },
    { headers: { "Cache-Control": "no-store" } }
  );
}
