import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getArtworkCategory } from "@/lib/categories";
import { recordArtworkView } from "@/lib/visitors";

const SESSION_COOKIE_NAME = "nra_sid";
const BOT_USER_AGENT_RE =
  /bot|crawler|spider|slurp|lighthouse|headlesschrome|pingdom|uptimerobot/i;

export async function POST(request: NextRequest) {
  const userAgent = request.headers.get("user-agent") ?? "";
  if (!userAgent || BOT_USER_AGENT_RE.test(userAgent)) {
    return NextResponse.json({ ok: true, skipped: "bot" });
  }

  let body: {
    paintingId?: unknown;
    slug?: unknown;
    title?: unknown;
    medium?: unknown;
    series?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const paintingId =
    typeof body.paintingId === "string" ? body.paintingId.trim() : "";
  const medium = typeof body.medium === "string" ? body.medium.trim() : "";
  const series = typeof body.series === "string" ? body.series.trim() : "";
  const slug = typeof body.slug === "string" ? body.slug.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";

  if (!paintingId) {
    return NextResponse.json(
      { error: "paintingId is required." },
      { status: 400 }
    );
  }

  const existingSessionId = request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim();
  const isNewSessionCookie = !existingSessionId;
  const sessionId = existingSessionId || crypto.randomUUID();
  const category = getArtworkCategory({ medium, series });

  try {
    await recordArtworkView({ sessionId, paintingId, slug, title, category });
  } catch (error) {
    console.error("Failed to record artwork view:", error);
  }

  const response = NextResponse.json({ ok: true, category });
  if (isNewSessionCookie) {
    response.cookies.set(SESSION_COOKIE_NAME, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
  }

  return response;
}
