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

    const { data: created, error } = await adminClient.auth.admin.createUser({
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

    // Resolve the user's UUID from created user or profiles table
    let userId = created?.user?.id;
    if (!userId) {
      const { data: profile } = await adminClient
        .from("profiles")
        .select("id")
        .eq("email", cred.email)
        .single();
      userId = profile?.id;
    }

    // Seed sample pets, health records & reminders for the Demo Pet Parent if empty
    if (userId && (cred.role === "pet_parent" || cred.role === "customer")) {
      let { data: customer } = await adminClient
        .from("customers")
        .select("id")
        .eq("user_id", userId)
        .single();

      if (!customer) {
        const { data: newCust } = await adminClient
          .from("customers")
          .insert({
            user_id: userId,
            full_name: cred.name,
            email: cred.email,
            phone: "+91 98450 11223",
            is_demo: true,
          })
          .select("id")
          .single();
        customer = newCust;
      }

      if (customer) {
        const { data: existingPets } = await adminClient
          .from("pets")
          .select("id")
          .eq("customer_id", customer.id)
          .limit(1);

        if (!existingPets || existingPets.length === 0) {
          const { data: insertedPets } = await adminClient
            .from("pets")
            .insert([
              {
                customer_id: customer.id,
                owner_id: userId,
                name: "Milo",
                species: "DOG",
                breed: "Golden Retriever",
                size_category: "LARGE",
                weight_kg: 28.5,
                gender: "MALE",
                date_of_birth: "2022-05-14",
                coat_type: "Double / Long",
                allergies: "Chicken, Wheat",
                existing_conditions: "Mild seasonal skin allergy",
                temperament: "Friendly & playful",
                emergency_contact: "+91 98450 11223",
                vaccination_status: "UP_TO_DATE",
                photo_url:
                  "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400",
                is_demo: true,
              },
              {
                customer_id: customer.id,
                owner_id: userId,
                name: "Bruno",
                species: "DOG",
                breed: "Beagle",
                size_category: "MEDIUM",
                weight_kg: 13.2,
                gender: "MALE",
                date_of_birth: "2023-08-22",
                coat_type: "Short / Smooth",
                temperament: "Curious & energetic",
                emergency_contact: "+91 98450 11223",
                vaccination_status: "UP_TO_DATE",
                photo_url:
                  "https://images.unsplash.com/photo-1505628346881-b72b27e84530?auto=format&fit=crop&q=80&w=400",
                is_demo: true,
              },
            ])
            .select("id, name");

          const milo = insertedPets?.find((p) => p.name === "Milo");
          const bruno = insertedPets?.find((p) => p.name === "Bruno");

          if (milo && bruno) {
            const today = new Date();
            const fmt = (offsetDays: number) => {
              const d = new Date(today.getTime() + offsetDays * 86400000);
              return d.toISOString().split("T")[0];
            };

            await adminClient.from("health_records").insert([
              {
                pet_id: milo.id,
                owner_id: userId,
                category: "VACCINATION",
                title: "Anti-Rabies Annual Booster",
                record_date: fmt(-90),
                next_due_date: fmt(275),
                vet_or_clinic_name: "Indiranagar Pet Care Clinic",
                notes: "Annual booster administered; no adverse reaction.",
                is_verified: true,
                is_demo: true,
              },
              {
                pet_id: bruno.id,
                owner_id: userId,
                category: "VACCINATION",
                title: "DHPPi 7-in-1 Vaccine",
                record_date: fmt(-60),
                next_due_date: fmt(305),
                vet_or_clinic_name: "Indiranagar Pet Care Clinic",
                notes: "Core puppy/adult booster completed.",
                is_verified: true,
                is_demo: true,
              },
              {
                pet_id: milo.id,
                owner_id: userId,
                category: "DEWORMING",
                title: "Quarterly Deworming Tablet",
                record_date: fmt(-30),
                next_due_date: fmt(60),
                dosage: "1 tablet (Drontal Plus)",
                notes: "Routine deworming completed.",
                is_verified: false,
                is_demo: true,
              },
            ]);

            await adminClient.from("reminders").insert([
              {
                pet_id: bruno.id,
                owner_id: userId,
                category: "MEDICATION",
                title: "Tick & Flea Chewable",
                description: "Monthly Bravecto / Simparica dose",
                due_date: fmt(-2),
                due_time: "09:00",
                repeat_interval: "MONTHLY",
                status: "OVERDUE",
                is_demo: true,
              },
              {
                pet_id: milo.id,
                owner_id: userId,
                category: "GROOMING",
                title: "Full Grooming & Coat Trim",
                description: "Bath, brush-out & nail trim",
                due_date: fmt(5),
                due_time: "11:00",
                repeat_interval: "MONTHLY",
                status: "UPCOMING",
                is_demo: true,
              },
              {
                pet_id: milo.id,
                owner_id: userId,
                category: "VET_APPOINTMENT",
                title: "Seasonal Allergy Checkup",
                description: "Follow-up skin & ear check",
                due_date: fmt(12),
                due_time: "16:30",
                repeat_interval: "NONE",
                status: "UPCOMING",
                is_demo: true,
              },
            ]);
          }
        }
      }
    }

    return NextResponse.json({ ok: true, role: cred.role, userId });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to provision demo account." },
      { status: 500 }
    );
  }
}
