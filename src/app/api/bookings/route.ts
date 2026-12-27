import { NextRequest, NextResponse } from "next/server";
import globalStore from "@/lib/data/store";
import { generateBookingReference } from "@/lib/utils";
import { getActiveAuthContext } from "@/lib/auth/session";
import { AppointmentStatus } from "@/lib/types";

const ALLOWED_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "REJECTED", "CANCELLED"],
  CONFIRMED: ["CHECKED_IN", "IN_PROGRESS", "COMPLETED", "CANCELLED", "NO_SHOW"],
  CHECKED_IN: ["IN_PROGRESS", "COMPLETED", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export async function GET(req: NextRequest) {
  const ctx = await getActiveAuthContext();
  if (!ctx.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const customerId = searchParams.get("customerId");
  const scope = searchParams.get("scope");

  if (ctx.mode === "supabase" && ctx.supabase) {
    let query = ctx.supabase
      .from("appointments")
      .select(
        "*, pet:pets(id, name, breed, size_category), service:services(id, name), groomer:groomers(id, name), customer:customers(id, full_name)"
      )
      .order("created_at", { ascending: false });

    const role = (ctx.role || "pet_parent").toLowerCase();
    const isStaff = ["provider", "groomer", "veterinarian", "admin"].includes(role);
    if (!isStaff && scope !== "all") {
      const { data: cust } = await ctx.supabase
        .from("customers")
        .select("id")
        .eq("user_id", ctx.userId)
        .single();
      if (cust?.id) {
        query = query.eq("customer_id", cust.id);
      }
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ appointments: data || [], mode: "supabase" });
  }

  const customer = customerId
    ? { id: customerId }
    : globalStore.getCustomerByUserId(ctx.userId) ||
      globalStore.getCustomers()[0];

  const appointments = globalStore.getAppointments(
    ctx.role === "admin" || scope === "all" ? {} : { customerId: customer?.id }
  );
  return NextResponse.json({ appointments, mode: "demo" });
}

export async function PATCH(req: NextRequest) {
  try {
    const ctx = await getActiveAuthContext();
    if (!ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { id, status, reason } = await req.json();
    if (!id || !status) {
      return NextResponse.json(
        { error: "Appointment id and status are required." },
        { status: 400 }
      );
    }

    const role = (ctx.role || "pet_parent").toLowerCase();
    const isStaff = ["provider", "groomer", "veterinarian", "admin"].includes(role);
    if (!isStaff && status !== "CANCELLED") {
      return NextResponse.json(
        {
          error:
            "Forbidden: Only providers, veterinarians, or admins can confirm, reject, or complete bookings.",
        },
        { status: 403 }
      );
    }

    if (ctx.mode === "supabase" && ctx.supabase) {
      const { data: existing, error: fetchErr } = await ctx.supabase
        .from("appointments")
        .select("id, status")
        .eq("id", id)
        .single();

      if (fetchErr || !existing) {
        return NextResponse.json(
          { error: "Appointment not found." },
          { status: 404 }
        );
      }

      const currentStatus = existing.status as AppointmentStatus;
      const nextStatus = status as AppointmentStatus;
      if (
        currentStatus !== nextStatus &&
        !ALLOWED_TRANSITIONS[currentStatus]?.includes(nextStatus)
      ) {
        return NextResponse.json(
          {
            error: `Invalid booking transition from ${currentStatus} to ${nextStatus}.`,
          },
          { status: 400 }
        );
      }

      const { data: updated, error: updateErr } = await ctx.supabase
        .from("appointments")
        .update({
          status: nextStatus,
          ...(reason ? { cancellation_reason: reason } : {}),
        })
        .eq("id", id)
        .select(
          "*, pet:pets(id, name, breed), service:services(id, name), groomer:groomers(id, name), customer:customers(id, full_name)"
        )
        .single();

      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 400 });
      }
      return NextResponse.json({ appointment: updated, mode: "supabase" });
    }

    const updated = globalStore.updateAppointmentStatus(id, status, reason);
    return NextResponse.json({ appointment: updated, mode: "demo" });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to update appointment." },
      { status: 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getActiveAuthContext();
    const body = await req.json();

    const {
      customerId,
      petId,
      serviceId,
      groomerId,
      scheduledDate,
      startTime,
      endTime,
      petSize,
      basePrice,
      addonsTotal,
      totalAmount,
      specialInstructions,
      items,
      paymentMethod,
    } = body;

    if (!petId || !serviceId || !scheduledDate || !startTime || !endTime) {
      return NextResponse.json(
        { error: "Missing required booking fields." },
        { status: 400 }
      );
    }

    const referenceCode = generateBookingReference();

    if (ctx.mode === "supabase" && ctx.supabase) {
      if (!ctx.userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      let { data: customer } = await ctx.supabase
        .from("customers")
        .select("id")
        .eq("user_id", ctx.userId)
        .single();

      if (!customer) {
        const { data: createdCust, error: custErr } = await ctx.supabase
          .from("customers")
          .insert({
            user_id: ctx.userId,
            full_name: ctx.fullName || ctx.email?.split("@")[0] || "Pet Parent",
            email: ctx.email || "",
            phone: "",
          })
          .select("id")
          .single();
        if (custErr) {
          return NextResponse.json({ error: custErr.message }, { status: 500 });
        }
        customer = createdCust;
      }

      const targetGroomerId =
        groomerId || "d0000000-0000-0000-0000-000000000001";

      // Check overlapping bookings in Supabase
      const { data: existingSlots } = await ctx.supabase
        .from("appointments")
        .select("id, start_time, end_time, status")
        .eq("groomer_id", targetGroomerId)
        .eq("scheduled_date", scheduledDate)
        .not("status", "in", '("CANCELLED","REJECTED")');

      const hasConflict = (existingSlots || []).some((slot: any) => {
        const s = String(slot.start_time).slice(0, 5);
        const e = String(slot.end_time).slice(0, 5);
        return startTime < e && endTime > s;
      });

      if (hasConflict) {
        return NextResponse.json(
          { error: "Selected time slot is already booked for this groomer." },
          { status: 409 }
        );
      }

      const { data: appointment, error: insertErr } = await ctx.supabase
        .from("appointments")
        .insert({
          reference_code: referenceCode,
          customer_id: customer!.id,
          pet_id: petId,
          groomer_id: targetGroomerId,
          service_id: serviceId,
          scheduled_date: scheduledDate,
          start_time: startTime,
          end_time: endTime,
          status: "PENDING",
          pet_size: petSize || "SMALL",
          base_price: basePrice || 0,
          addons_total: addonsTotal || 0,
          total_amount: totalAmount || basePrice || 0,
          deposit_amount: 0,
          special_instructions: specialInstructions || null,
          is_demo: false,
        })
        .select(
          "*, pet:pets(id, name, breed), service:services(id, name), groomer:groomers(id, name), customer:customers(id, full_name)"
        )
        .single();

      if (insertErr || !appointment) {
        return NextResponse.json(
          { error: insertErr?.message || "Failed to save booking." },
          { status: 400 }
        );
      }

      if (Array.isArray(items) && items.length > 0) {
        await ctx.supabase.from("appointment_items").insert(
          items.map((it: any) => ({
            appointment_id: appointment.id,
            item_type: it.item_type === "ADDON" ? "ADDON" : "SERVICE",
            item_id: it.item_id || serviceId,
            name: it.name || "Grooming Service",
            unit_price: it.unit_price || 0,
            duration_mins: it.duration_mins || 30,
          }))
        );
      }

      if (paymentMethod) {
        await ctx.supabase.from("payments").insert({
          appointment_id: appointment.id,
          amount: totalAmount || basePrice || 0,
          payment_method: paymentMethod,
          payment_status: paymentMethod === "CASH" ? "PENDING" : "COMPLETED",
          transaction_ref: `${paymentMethod}-${Date.now()}`,
          is_deposit: false,
          is_demo: false,
        });
      }

      return NextResponse.json({
        success: true,
        appointment,
        mode: "supabase",
      });
    }

    if (!customerId) {
      return NextResponse.json(
        { error: "Missing customerId." },
        { status: 400 }
      );
    }

    const appointment = globalStore.createAppointment({
      reference_code: referenceCode,
      customer_id: customerId,
      pet_id: petId,
      groomer_id: groomerId || "d0000000-0000-0000-0000-000000000001",
      service_id: serviceId,
      scheduled_date: scheduledDate,
      start_time: startTime,
      end_time: endTime,
      status: "PENDING",
      pet_size: petSize,
      base_price: basePrice,
      addons_total: addonsTotal || 0,
      total_amount: totalAmount,
      deposit_amount: 0,
      special_instructions: specialInstructions,
      items: items || [],
      is_demo: true,
    });

    if (paymentMethod) {
      globalStore.recordPayment({
        appointment_id: appointment.id,
        amount: totalAmount,
        payment_method: paymentMethod,
        payment_status: paymentMethod === "CASH" ? "PENDING" : "COMPLETED",
        transaction_ref: `${paymentMethod}-${Date.now()}`,
        is_deposit: false,
        is_demo: true,
      });
    }

    return NextResponse.json({
      success: true,
      appointment,
      mode: "demo",
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to create booking." },
      { status: 409 }
    );
  }
}
