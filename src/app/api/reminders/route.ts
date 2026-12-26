import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getActiveAuthContext,
  canUserAccessPetDemo,
  canUserModifyPetDemo,
} from "@/lib/auth/session";
import globalStore from "@/lib/data/store";
import { Reminder, ReminderStatus } from "@/lib/types";

const ReminderSchema = z.object({
  pet_id: z.string().min(1),
  category: z.enum([
    "VACCINATION",
    "MEDICATION",
    "DEWORMING",
    "GROOMING",
    "VET_APPOINTMENT",
    "HEALTH_CHECKUP",
  ]),
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().max(400).optional(),
  due_date: z.string().min(1),
  due_time: z.string().optional(),
  repeat_interval: z
    .enum(["NONE", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"])
    .default("NONE"),
});

export async function GET(req: NextRequest) {
  const ctx = await getActiveAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const petId = searchParams.get("petId") || "ALL";
  const status = searchParams.get("status") || "ALL";

  if (ctx.mode === "supabase" && ctx.supabase) {
    let query = ctx.supabase
      .from("reminders")
      .select("*")
      .order("due_date", { ascending: true });
    if (petId !== "ALL") query = query.eq("pet_id", petId);
    if (status !== "ALL") query = query.eq("status", status);

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ reminders: data || [], mode: "supabase" });
  }

  const reminders = globalStore.getReminders({ petId, status }).filter((rem) => {
    const pet = globalStore.getPetById(rem.pet_id);
    return pet
      ? canUserAccessPetDemo(pet, ctx.userId!, ctx.role!, ctx.email)
      : false;
  });

  return NextResponse.json({ reminders, mode: "demo" });
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getActiveAuthContext();
    if (!ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = ReminderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reminder." },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().split("T")[0];
    const computedStatus: ReminderStatus =
      parsed.data.due_date < today
        ? "OVERDUE"
        : parsed.data.due_date === today
        ? "DUE_TODAY"
        : "UPCOMING";

    if (ctx.mode === "supabase" && ctx.supabase) {
      const { data, error } = await ctx.supabase
        .from("reminders")
        .insert({
          ...parsed.data,
          owner_id: ctx.userId,
          status: computedStatus,
          is_demo: false,
        })
        .select("*")
        .single();
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 403 });
      }
      return NextResponse.json({ reminder: data, mode: "supabase" }, { status: 201 });
    }

    const pet = globalStore.getPetById(parsed.data.pet_id);
    if (!pet || !canUserModifyPetDemo(pet, ctx.userId, ctx.role!)) {
      return NextResponse.json(
        { error: "Forbidden: You cannot create reminders for this pet." },
        { status: 403 }
      );
    }

    const newReminder: Reminder = {
      id: `rem-${Date.now()}`,
      ...parsed.data,
      owner_id: ctx.userId,
      status: computedStatus,
      is_demo: true,
      created_at: new Date().toISOString(),
    };

    globalStore.saveReminder(newReminder);
    return NextResponse.json({ reminder: newReminder, mode: "demo" }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to create reminder." },
      { status: 500 }
    );
  }
}

