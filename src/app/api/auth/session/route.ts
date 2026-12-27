import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import globalStore from "@/lib/data/store";
import { getActiveAuthContext, DEMO_SESSION_COOKIE } from "@/lib/auth/session";
import { UserRole } from "@/lib/types";

export async function GET() {
  const ctx = await getActiveAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  if (ctx.mode === "supabase") {
    return NextResponse.json({
      authenticated: true,
      mode: "supabase",
      user: {
        id: ctx.userId,
        email: ctx.email,
        role: ctx.role || "pet_parent",
        full_name: ctx.fullName || ctx.email?.split("@")[0] || "User",
      },
    });
  }

  const profile = globalStore
    .getProfiles()
    .find((p) => p.id === ctx.userId);

  return NextResponse.json({
    authenticated: true,
    mode: "demo",
    user: {
      id: ctx.userId,
      email: ctx.email || profile?.email || "",
      role: ctx.role || "pet_parent",
      full_name: profile?.full_name || "Pet Parent",
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, email, password, fullName, phone, city, role, userId } = body;

    let profile;
    let redirectPath = "/account";

    if (action === "register") {
      if (!email || !password || !fullName) {
        return NextResponse.json(
          { error: "Full name, email, and password are required." },
          { status: 400 }
        );
      }
      const res = globalStore.registerAccount({
        fullName,
        email,
        phone: phone || "+91 90000 00000",
        city,
        password,
        role: (role as UserRole) || "pet_parent",
      });
      profile = res.profile;
      redirectPath = res.redirectPath;
    } else if (action === "demo-switch" && role) {
      globalStore.setSession(role as UserRole, userId);
      const sess = globalStore.getSession();
      profile = sess.profile;
      redirectPath =
        profile.role === "admin"
          ? "/admin"
          : profile.role === "veterinarian"
          ? "/vet"
          : profile.role === "provider" || profile.role === "groomer"
          ? "/provider"
          : "/account";
    } else {
      if (!email || !password) {
        return NextResponse.json(
          { error: "Email and password are required." },
          { status: 400 }
        );
      }
      const res = globalStore.authenticateWithCredentials(email, password);
      profile = res.profile;
      redirectPath = res.redirectPath;
    }

    const cookiePayload = JSON.stringify({
      userId: profile.id,
      role: profile.role,
      email: profile.email,
      fullName: profile.full_name,
    });

    const response = NextResponse.json({
      authenticated: true,
      user: profile,
      redirectPath,
    });

    response.cookies.set(DEMO_SESSION_COOKIE, cookiePayload, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Authentication failed." },
      { status: 401 }
    );
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_SESSION_COOKIE);
  const response = NextResponse.json({ authenticated: false });
  response.cookies.delete(DEMO_SESSION_COOKIE);
  return response;
}

