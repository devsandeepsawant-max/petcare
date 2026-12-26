import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getActiveAuthContext, canUserAccessPetDemo } from "@/lib/auth/session";
import globalStore from "@/lib/data/store";
import { Pet } from "@/lib/types";

const CreatePetSchema = z.object({
  name: z.string().trim().min(1, "Pet name is required").max(80),
  species: z.enum(["DOG", "CAT", "BIRD", "RABBIT", "OTHER"]).default("DOG"),
  breed: z.string().trim().min(1, "Breed is required").max(100),
  size_category: z.enum(["SMALL", "MEDIUM", "LARGE"]).default("SMALL"),
  weight_kg: z.number().positive("Weight must be positive").max(150),
  gender: z.enum(["MALE", "FEMALE"]),
  date_of_birth: z.string().optional(),
  blood_group: z.string().max(40).optional(),
  microchip_id: z.string().max(80).optional(),
  coat_type: z.string().max(100).default("Short / Smooth"),
  allergies: z.string().max(300).optional(),
  existing_conditions: z.string().max(300).optional(),
  temperament: z.string().max(200).default("Friendly"),
  special_handling_notes: z.string().max(500).optional(),
  emergency_contact: z.string().max(120).optional(),
  vaccination_status: z
    .enum(["UP_TO_DATE", "EXPIRED", "NOT_DECLARED"])
    .default("NOT_DECLARED"),
  photo_url: z.string().optional(),
});

export async function GET() {
  const ctx = await getActiveAuthContext();

  if (ctx.mode === "supabase") {
    if (!ctx.userId || !ctx.supabase) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { data, error } = await ctx.supabase
      .from("pets")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ pets: data || [], mode: "supabase" });
  }

  const pets = globalStore
    .getAllPets()
    .filter((p) =>
      canUserAccessPetDemo(p, ctx.userId!, ctx.role!, ctx.email)
    );
  return NextResponse.json({ pets, mode: "demo" });
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getActiveAuthContext();
    if (!ctx.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreatePetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid pet data." },
        { status: 400 }
      );
    }

    if (ctx.mode === "supabase" && ctx.supabase) {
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
            full_name: ctx.email?.split("@")[0] || "Pet Parent",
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

      const { data: pet, error } = await ctx.supabase
        .from("pets")
        .insert({
          ...parsed.data,
          customer_id: customer!.id,
          owner_id: ctx.userId,
          is_demo: false,
        })
        .select("*")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ pet, mode: "supabase" }, { status: 201 });
    }

    const customer =
      globalStore.getCustomerByUserId(ctx.userId) ||
      globalStore.getCustomers()[0];

    const newPet: Pet = {
      id: `pet-${Date.now()}`,
      customer_id: customer.id,
      owner_id: ctx.userId,
      ...parsed.data,
      is_demo: true,
      created_at: new Date().toISOString(),
    };

    globalStore.savePet(newPet);
    return NextResponse.json({ pet: newPet, mode: "demo" }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Failed to create pet." },
      { status: 500 }
    );
  }
}

