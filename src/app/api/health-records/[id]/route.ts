import { NextRequest, NextResponse } from "next/server";
import { getActiveAuthContext, canUserModifyPetDemo } from "@/lib/auth/session";
import globalStore from "@/lib/data/store";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await getActiveAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const updates = await req.json();

  if (ctx.mode === "supabase" && ctx.supabase) {
    const { data, error } = await ctx.supabase
      .from("health_records")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();
    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Forbidden or not found." },
        { status: 403 }
      );
    }
    return NextResponse.json({ record: data });
  }

  const existing = globalStore.getHealthRecords().find((r) => r.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }

  const pet = globalStore.getPetById(existing.pet_id);
  if (!pet || !canUserModifyPetDemo(pet, ctx.userId, ctx.role!)) {
    return NextResponse.json(
      { error: "Forbidden: You cannot edit this health record." },
      { status: 403 }
    );
  }

  const updated = globalStore.saveHealthRecord({ ...existing, ...updates, id });
  return NextResponse.json({ record: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await getActiveAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (ctx.mode === "supabase" && ctx.supabase) {
    const { error } = await ctx.supabase
      .from("health_records")
      .delete()
      .eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ deleted: true });
  }

  const existing = globalStore.getHealthRecords().find((r) => r.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }

  const pet = globalStore.getPetById(existing.pet_id);
  if (!pet || !canUserModifyPetDemo(pet, ctx.userId, ctx.role!)) {
    return NextResponse.json(
      { error: "Forbidden: You cannot delete this health record." },
      { status: 403 }
    );
  }

  globalStore.deleteHealthRecord(id);
  return NextResponse.json({ deleted: true });
}

