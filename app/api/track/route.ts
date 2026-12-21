import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { recordVisitor } from "@/lib/visitors";

const VISITOR_COOKIE_NAME = "nra_vid";
const SESSION_COOKIE_NAME = "nra_sid";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const BOT_USER_AGENT_RE =
  /bot|crawler|spider|slurp|lighthouse|headlesschrome|pingdom|uptimerobot/i;

export async function POST(request: NextRequest) {
  const userAgent = request.headers.get("user-agent") ?? "";
  if (!userAgent || BOT_USER_AGENT_RE.test(userAgent)) {
    return NextResponse.json({ ok: true, skipped: "bot" });
  }

  const existingVisitorId = request.cookies.get(VISITOR_COOKIE_NAME)?.value?.trim();
  const isNewVisitorCookie = !existingVisitorId;
  const visitorId = existingVisitorId || crypto.randomUUID();

  const existingSessionId = request.cookies.get(SESSION_COOKIE_NAME)?.value?.trim();
  const isNewSessionCookie = !existingSessionId;
  const sessionId = existingSessionId || crypto.randomUUID();

  try {
    await recordVisitor(visitorId);
  } catch (error) {
    console.error("Failed to record visitor:", error);
  }

  const response = NextResponse.json({ ok: true });

  if (isNewVisitorCookie) {
    response.cookies.set(VISITOR_COOKIE_NAME, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ONE_YEAR_SECONDS,
    });
  }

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
