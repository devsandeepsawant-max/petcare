import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { DEMO_CREDENTIALS } from "@/lib/data/store";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json();
    const cred = DEMO_CREDENTIALS.find(
      (c) =>
        c.email.toLowerCase() === String(email || "").trim().toLowerCase() &&
        c.password === password
    );

    if (!cred) {
      return NextResponse.json(
        { error: "Not a valid demo credential." },
        { status: 400 }
      );
    }

    const supabaseUrl =
      process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
    const serviceKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SECRET_KEY ||
      "";

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { error: "Supabase service/secret key is not configured on the server." },
        { status: 500 }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error } = await adminClient.auth.admin.createUser({
      email: cred.email,
      password: cred.password,
      email_confirm: true,
      user_metadata: {
        full_name: cred.name,
        role: cred.role,
        city: "Bangalore",
      },
    });

    if (error && !error.message.toLowerCase().includes("already")) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true, role: cred.role });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to provision demo account." },
      { status: 500 }
    );
  }
}
