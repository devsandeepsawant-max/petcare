import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  "";

const isSupabaseActive = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith("https://") &&
    !supabaseUrl.includes("your-project")
);

const DEMO_SESSION_COOKIE = "petcare_demo_session";

function getDashboardForRole(role: string): string {
  const r = role.toLowerCase();
  if (r === "admin") return "/admin";
  if (r === "veterinarian") return "/vet";
  if (r === "provider" || r === "groomer") return "/provider";
  return "/account";
}

function enforceRoleRoute(
  request: NextRequest,
  pathname: string,
  role: string
): NextResponse | null {
  const r = role.toLowerCase();
  if (pathname.startsWith("/admin") && r !== "admin") {
    return NextResponse.redirect(new URL(getDashboardForRole(r), request.url));
  }
  if (
    pathname.startsWith("/provider") &&
    !["provider", "groomer", "admin"].includes(r)
  ) {
    return NextResponse.redirect(new URL(getDashboardForRole(r), request.url));
  }
  if (
    pathname.startsWith("/vet") &&
    !["veterinarian", "admin"].includes(r)
  ) {
    return NextResponse.redirect(new URL(getDashboardForRole(r), request.url));
  }
  if (
    pathname.startsWith("/groomer") &&
    !["provider", "groomer", "admin"].includes(r)
  ) {
    return NextResponse.redirect(new URL(getDashboardForRole(r), request.url));
  }
  return null;
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const pathname = request.nextUrl.pathname;

  if (!isSupabaseActive) {
    const rawCookie = request.cookies.get(DEMO_SESSION_COOKIE)?.value;
    let demoRole = "pet_parent";
    if (rawCookie) {
      try {
        const parsed = JSON.parse(rawCookie);
        if (parsed?.role) demoRole = String(parsed.role);
      } catch {
        // fallback to pet_parent
      }
    }
    const denied = enforceRoleRoute(request, pathname, demoRole);
    if (denied) return denied;
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options?: Record<string, unknown>;
        }[]
      ) {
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isProtected =
    pathname.startsWith("/account") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/provider") ||
    pathname.startsWith("/vet") ||
    pathname.startsWith("/groomer");

  if (isProtected && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const role = profile?.role || (user.user_metadata?.role as string) || "pet_parent";
    const denied = enforceRoleRoute(request, pathname, role);
    if (denied) return denied;
  }

  return response;
}

export const config = {
  matcher: [
    "/account/:path*",
    "/admin/:path*",
    "/provider/:path*",
    "/vet/:path*",
    "/groomer/:path*",
  ],
};

