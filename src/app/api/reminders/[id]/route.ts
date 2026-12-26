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

  const { status, snoozeDays } = await req.json();

  if (ctx.mode === "supabase" && ctx.supabase) {
    const updatePayload: Record<string, any> = { status };
    if (status === "COMPLETED") {
      updatePayload.completed_at = new Date().toISOString();
    } else if (status === "SNOOZED" && snoozeDays) {
      const nextDate = new Date(Date.now() + snoozeDays * 86400000)
        .toISOString()
        .split("T")[0];
      updatePayload.due_date = nextDate;
      updatePayload.snoozed_until = nextDate;
      updatePayload.status = "UPCOMING";
    }

    const { data, error } = await ctx.supabase
      .from("reminders")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Forbidden or not found." },
        { status: 403 }
      );
    }
    return NextResponse.json({ reminder: data });
  }

  const existing = globalStore.getReminders().find((r) => r.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Reminder not found." }, { status: 404 });
  }

  const pet = globalStore.getPetById(existing.pet_id);
  if (!pet || !canUserModifyPetDemo(pet, ctx.userId, ctx.role!)) {
    return NextResponse.json(
      { error: "Forbidden: You cannot modify this reminder." },
      { status: 403 }
    );
  }

  const updated = globalStore.updateReminderStatus(id, status, snoozeDays);
  return NextResponse.json({ reminder: updated });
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
    const { error } = await ctx.supabase.from("reminders").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }
    return NextResponse.json({ deleted: true });
  }

  const existing = globalStore.getReminders().find((r) => r.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Reminder not found." }, { status: 404 });
  }

  const pet = globalStore.getPetById(existing.pet_id);
  if (!pet || !canUserModifyPetDemo(pet, ctx.userId, ctx.role!)) {
    return NextResponse.json(
      { error: "Forbidden: You cannot delete this reminder." },
      { status: 403 }
    );
  }

  globalStore.deleteReminder(id);
  return NextResponse.json({ deleted: true });
}

