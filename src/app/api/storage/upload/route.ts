import { NextRequest, NextResponse } from "next/server";
import { getActiveAuthContext } from "@/lib/auth/session";

const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_DOC_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export async function POST(req: NextRequest) {
  try {
    const ctx = await getActiveAuthContext();
    if (!ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const bucket = (formData.get("bucket") as string) || "pet-documents";

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (bucket !== "pet-photos" && bucket !== "pet-documents") {
      return NextResponse.json({ error: "Invalid storage bucket." }, { status: 400 });
    }

    const maxBytes = bucket === "pet-photos" ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        {
          error: `File exceeds ${bucket === "pet-photos" ? "5 MB" : "10 MB"} limit.`,
        },
        { status: 400 }
      );
    }

    const allowed =
      bucket === "pet-photos" ? ALLOWED_PHOTO_TYPES : ALLOWED_DOC_TYPES;
    if (!allowed.includes(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type." },
        { status: 400 }
      );
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const objectPath = `${ctx.userId}/${Date.now()}_${safeName}`;

    if (ctx.mode === "supabase" && ctx.supabase) {
      const arrayBuffer = await file.arrayBuffer();
      const { error } = await ctx.supabase.storage
        .from(bucket)
        .upload(objectPath, arrayBuffer, {
          contentType: file.type,
          upsert: false,
        });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      if (bucket === "pet-photos") {
        const { data: pub } = ctx.supabase.storage
          .from(bucket)
          .getPublicUrl(objectPath);
        return NextResponse.json({
          url: pub.publicUrl,
          path: objectPath,
          name: file.name,
          mode: "supabase",
        });
      }

      const { data: signed, error: signErr } = await ctx.supabase.storage
        .from(bucket)
        .createSignedUrl(objectPath, 3600);

      if (signErr) {
        return NextResponse.json({ error: signErr.message }, { status: 500 });
      }

      return NextResponse.json({
        url: signed.signedUrl,
        path: objectPath,
        name: file.name,
        mode: "supabase",
      });
    }

    // Demo mode fallback: return validated metadata + base64 data URI
    const bytes = Buffer.from(await file.arrayBuffer());
    const dataUri = `data:${file.type};base64,${bytes.toString("base64")}`;

    return NextResponse.json({
      url: dataUri,
      path: objectPath,
      name: file.name,
      mode: "demo",
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "File upload failed." },
      { status: 500 }
    );
  }
}

