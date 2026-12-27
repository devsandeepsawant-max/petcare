import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getActiveAuthContext,
  canUserAccessPetDemo,
  canUserModifyPetDemo,
} from "@/lib/auth/session";
import globalStore from "@/lib/data/store";
import { HealthRecord } from "@/lib/types";

const HealthRecordSchema = z.object({
  pet_id: z.string().min(1),
  category: z.enum([
    "VACCINATION",
    "MEDICATION",
    "DEWORMING",
    "VET_CONSULTATION",
    "MEDICAL_REPORT",
    "PRESCRIPTION",
    "ALLERGY",
    "HEALTH_CHECKUP",
  ]),
  title: z.string().trim().min(1, "Title is required").max(160),
  record_date: z.string().min(1),
  next_due_date: z.string().optional(),
  vet_or_clinic_name: z.string().max(160).optional(),
  dosage: z.string().max(120).optional(),
  notes: z.string().max(1000).optional(),
  attachment_name: z.string().max(255).optional(),
  attachment_url: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const ctx = await getActiveAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const petId = searchParams.get("petId") || "ALL";
  const category = searchParams.get("category") || "ALL";

  if (ctx.mode === "supabase" && ctx.supabase) {
    let query = ctx.supabase
      .from("health_records")
      .select("*")
      .order("record_date", { ascending: false });
    if (petId !== "ALL") query = query.eq("pet_id", petId);
    if (category !== "ALL") query = query.eq("category", category);

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ records: data || [], mode: "supabase" });
  }

  const allRecords = globalStore.getHealthRecords({ petId, category });
  const authorizedRecords = allRecords.filter((rec) => {
    const pet = globalStore.getPetById(rec.pet_id);
    if (!pet) return false;
    return canUserAccessPetDemo(pet, ctx.userId!, ctx.role!, ctx.email);
  });

  return NextResponse.json({ records: authorizedRecords, mode: "demo" });
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getActiveAuthContext();
    if (!ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = HealthRecordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid health record." },
        { status: 400 }
      );
    }

    if (ctx.mode === "supabase" && ctx.supabase) {
      const { data, error } = await ctx.supabase
        .from("health_records")
        .insert({
          ...parsed.data,
          owner_id: ctx.userId,
          is_demo: false,
        })
        .select("*")
        .single();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
      return NextResponse.json({ record: data, mode: "supabase" }, { status: 201 });
    }

    const pet = globalStore.getPetById(parsed.data.pet_id);
    const isVetAuthorized =
      ctx.role === "veterinarian" &&
      pet &&
      canUserAccessPetDemo(pet, ctx.userId, ctx.role, ctx.email);

    if (
      !pet ||
      (!canUserModifyPetDemo(pet, ctx.userId, ctx.role!) && !isVetAuthorized)
    ) {
      return NextResponse.json(
        { error: "Forbidden: You cannot add health records to this pet." },
        { status: 403 }
      );
    }

    const newRecord: HealthRecord = {
      id: `hr-${Date.now()}`,
      ...parsed.data,
      owner_id: ctx.userId,
      is_verified: false,
      is_demo: true,
      created_at: new Date().toISOString(),
    };

    globalStore.saveHealthRecord(newRecord);
    return NextResponse.json({ record: newRecord, mode: "demo" }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to save health record." },
      { status: 500 }
    );
  }
}

