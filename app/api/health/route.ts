import { NextResponse } from "next/server";
import { getStudioAuth } from "@/lib/auth";
import { getBackendStatus, isMongoConfigured } from "@/lib/env";
import { getDatabase } from "@/lib/mongodb";

export async function GET() {
  let mongoReachable = false;

  if (isMongoConfigured()) {
    try {
      const db = await getDatabase();
      await db.command({ ping: 1 });
      mongoReachable = true;
    } catch {
      mongoReachable = false;
    }
  }

  const auth = await getStudioAuth();
  if (!auth.authorized) {
    return NextResponse.json({
      ok: mongoReachable,
      mongoReachable,
    });
  }

  return NextResponse.json({
    ...getBackendStatus(),
    mongoReachable,
  });
}
