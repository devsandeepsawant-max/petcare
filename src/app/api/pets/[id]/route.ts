import { NextRequest, NextResponse } from "next/server";
import {
  getActiveAuthContext,
  canUserAccessPetDemo,
  canUserModifyPetDemo,
} from "@/lib/auth/session";
import globalStore from "@/lib/data/store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const ctx = await getActiveAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (ctx.mode === "supabase" && ctx.supabase) {
    const { data, error } = await ctx.supabase
      .from("pets")
      .select("*")
      .eq("id", id)
      .single();
    if (error || !data) {
      return NextResponse.json(
        { error: "Pet not found or access denied." },
        { status: 403 }
      );
    }
    return NextResponse.json({ pet: data });
  }

  const pet = globalStore.getPetById(id);
  if (!pet) {
    return NextResponse.json({ error: "Pet not found." }, { status: 404 });
  }
  if (!canUserAccessPetDemo(pet, ctx.userId, ctx.role!, ctx.email)) {
    return NextResponse.json(
      { error: "Forbidden: You do not own or care for this pet." },
      { status: 403 }
    );
  }
  return NextResponse.json({ pet });
}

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
      .from("pets")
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
    return NextResponse.json({ pet: data });
  }

  const pet = globalStore.getPetById(id);
  if (!pet) {
    return NextResponse.json({ error: "Pet not found." }, { status: 404 });
  }
  if (!canUserModifyPetDemo(pet, ctx.userId, ctx.role!)) {
    return NextResponse.json(
      { error: "Forbidden: Only the pet owner or admin can modify this profile." },
      { status: 403 }
    );
  }

  const updated = globalStore.savePet({ ...pet, ...updates, id: pet.id });
  return NextResponse.json({ pet: updated });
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
    const { error } = await ctx.supabase.from("pets").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ deleted: true });
  }

  const pet = globalStore.getPetById(id);
  if (!pet) {
    return NextResponse.json({ error: "Pet not found." }, { status: 404 });
  }
  if (!canUserModifyPetDemo(pet, ctx.userId, ctx.role!)) {
    return NextResponse.json(
      { error: "Forbidden: Only the pet owner or admin can delete this profile." },
      { status: 403 }
    );
  }

  globalStore.deletePet(id);
  return NextResponse.json({ deleted: true });
}

