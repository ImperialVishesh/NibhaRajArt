import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getStudioAuth } from "@/lib/auth";
import { isMongoConfigured } from "@/lib/env";
import { getArtistProfile, saveArtistProfile } from "@/lib/profile";
import type { ArtistProfile } from "@/lib/types";

export async function GET() {
  const profile = await getArtistProfile();
  return NextResponse.json({ profile });
}

export async function PUT(request: Request) {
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

  try {
    const body = (await request.json()) as Partial<
      Omit<ArtistProfile, "updatedAt">
    >;

    if (!body.artistName?.trim() || !body.statement?.trim()) {
      return NextResponse.json(
        { error: "Artist name and statement are required." },
        { status: 400 }
      );
    }

    const profile = await saveArtistProfile({
      artistName: body.artistName,
      tagline: body.tagline || "",
      location: body.location || "",
      statement: body.statement,
      biography: body.biography || "",
      exhibitions: Array.isArray(body.exhibitions) ? body.exhibitions : [],
      commissionsOpen: Boolean(body.commissionsOpen),
      contactEmail: body.contactEmail || "",
      instagramHandle: body.instagramHandle || "",
    });

    revalidateTag("profile", "max");
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/inquire");
    revalidatePath("/studio");

    return NextResponse.json({ profile });
  } catch (err) {
    console.error("PUT /api/profile failed:", err);
    return NextResponse.json(
      { error: "Failed to update artist profile." },
      { status: 500 }
    );
  }
}
