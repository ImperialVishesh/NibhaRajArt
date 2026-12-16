import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAdminEmail, isSupabaseConfigured } from "@/lib/env";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  if (!isSupabaseConfigured()) {
    return supabaseResponse;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isStudioRoute = pathname.startsWith("/studio");
  const isLoginRoute = pathname.startsWith("/studio/login");

  if (isStudioRoute && !isLoginRoute) {
    if (!user || !isAdminEmail(user.email)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/studio/login";
      if (user && !isAdminEmail(user.email)) {
        redirectUrl.searchParams.set("error", "unauthorized");
      }
      return NextResponse.redirect(redirectUrl);
    }
  }

  if (isLoginRoute && user && isAdminEmail(user.email)) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/studio";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}
