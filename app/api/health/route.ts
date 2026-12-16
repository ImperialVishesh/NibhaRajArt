import { NextResponse } from "next/server";
import { getBackendStatus, isMongoConfigured } from "@/lib/env";
import { getDatabase } from "@/lib/mongodb";

export async function GET() {
  const status = getBackendStatus();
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

  return NextResponse.json({
    ...status,
    mongoReachable,
  });
}
