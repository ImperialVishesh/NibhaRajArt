import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { isAdminEmail, isSupabaseConfigured } from "./env";
import { createSupabaseServerClient } from "./supabase/server";

export interface StudioAuthResult {
  user: User | null;
  authorized: boolean;
  reason?: "unconfigured" | "unauthenticated" | "forbidden";
}

export async function getStudioAuth(): Promise<StudioAuthResult> {
  if (!isSupabaseConfigured()) {
    return {
      user: null,
      authorized: false,
      reason: "unconfigured",
    };
  }

  const cookieStore = await cookies();
  const hasSupabaseSession = cookieStore
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));
  if (!hasSupabaseSession) {
    return {
      user: null,
      authorized: false,
      reason: "unauthenticated",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      user: null,
      authorized: false,
      reason: "unconfigured",
    };
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      user: null,
      authorized: false,
      reason: "unauthenticated",
    };
  }

  if (!isAdminEmail(user.email)) {
    return {
      user,
      authorized: false,
      reason: "forbidden",
    };
  }

  return {
    user,
    authorized: true,
  };
}
