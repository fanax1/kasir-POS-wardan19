import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/env";

const OWNER_ONLY_PATHS = ["/dashboard", "/menu", "/pengguna"];
const PROTECTED_PATHS = ["/kasir", "/riwayat", ...OWNER_ONLY_PATHS];

function isPathMatch(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/health") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const { url, anonKey } = getSupabaseConfig();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: { headers: request.headers },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  let userRole: "owner" | "kasir" | null = null;
  let isAuthenticated = false;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (profile && profile.is_active) {
      isAuthenticated = true;
      userRole = profile.role === "owner" ? "owner" : "kasir";
    }
  }

  if (pathname === "/login") {
    if (isAuthenticated && userRole) {
      const dest = userRole === "owner" ? "/dashboard" : "/kasir";
      return NextResponse.redirect(new URL(dest, request.url));
    }
    return response;
  }

  if (isPathMatch(pathname, PROTECTED_PATHS)) {
    if (!isAuthenticated || !userRole) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (isPathMatch(pathname, OWNER_ONLY_PATHS) && userRole !== "owner") {
      return NextResponse.redirect(new URL("/kasir", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
