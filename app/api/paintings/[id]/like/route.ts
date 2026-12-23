import crypto from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { togglePaintingLike } from "@/lib/likes";

const VISITOR_COOKIE_NAME = "nra_vid";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id) {
    return NextResponse.json(
      { error: "Painting id is required." },
      { status: 400 }
    );
  }

  const existingVisitorId = request.cookies.get(VISITOR_COOKIE_NAME)?.value?.trim();
  const isNewVisitorCookie = !existingVisitorId;
  const visitorId = existingVisitorId || crypto.randomUUID();

  const result = await togglePaintingLike(visitorId, id);
  if (!result) {
    return NextResponse.json(
      { error: "Artwork not found or database unavailable." },
      { status: 404 }
    );
  }

  revalidateTag("paintings", "max");

  const response = NextResponse.json(result);

  if (isNewVisitorCookie) {
    response.cookies.set(VISITOR_COOKIE_NAME, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ONE_YEAR_SECONDS,
    });
  }

  return response;
}
