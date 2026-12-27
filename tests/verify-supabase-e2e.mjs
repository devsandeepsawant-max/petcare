import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createServerClient } from "@supabase/ssr";

function loadEnv() {
  const map = {};
  for (const file of [".env.local", ".env"]) {
    const p = path.join(process.cwd(), file);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf-8").split(/\r?\n/)) {
      if (!line || line.trim().startsWith("#") || !line.includes("=")) continue;
      const idx = line.indexOf("=");
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      if (v && !map[k]) map[k] = v;
    }
  }
  return map;
}

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";

async function run() {
  console.log("Running Live Supabase E2E Flow Verification...");
  const env = loadEnv();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL;
  const supabaseKey =
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY;

  assert.ok(supabaseUrl && supabaseKey, "Supabase env vars must be set");

  // 1. Ensure demo user exists
  const seedRes = await fetch(`${BASE_URL}/api/auth/demo-seed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "rohit@example.com",
      password: "PetCare@123",
    }),
  });
  assert.equal(seedRes.status, 200, "demo-seed should return 200");

  // 2. Sign in via Supabase SSR client and capture session cookies
  const cookieJar = new Map();
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return Array.from(cookieJar.entries()).map(([name, value]) => ({
          name,
          value,
        }));
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          cookieJar.set(name, value);
        }
      },
    },
  });

  const { data: signInData, error: signInError } =
    await supabase.auth.signInWithPassword({
      email: "rohit@example.com",
      password: "PetCare@123",
    });
  assert.equal(signInError, null, `Supabase login failed: ${signInError?.message}`);
  assert.ok(signInData.user?.id, "Signed in user must have UUID");

  const cookieHeader = Array.from(cookieJar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
  assert.ok(cookieHeader.length > 10, "Session cookie must be captured");
  console.log("[PASS] 1. Logged in via Supabase Auth:", signInData.user.email);

  // 3. Add Pet -> POST /api/pets (mode must be "supabase")
  const addPetRes = await fetch(`${BASE_URL}/api/pets`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({
      name: "Luna SupabaseQA",
      species: "DOG",
      breed: "Cocker Spaniel",
      size_category: "MEDIUM",
      weight_kg: 12.5,
      gender: "FEMALE",
      coat_type: "Medium / Silky",
      allergies: "None",
      vaccination_status: "UP_TO_DATE",
    }),
  });
  const addPetBody = await addPetRes.json();
  assert.equal(
    addPetRes.status,
    201,
    `POST /api/pets failed (${addPetRes.status}): ${JSON.stringify(addPetBody)}`
  );
  assert.equal(addPetBody.mode, "supabase", "Pet must be saved in Supabase mode");
  const pet = addPetBody.pet;
  assert.ok(pet?.id, "Created pet must have UUID");
  console.log("[PASS] 2. Added Pet in Supabase DB:", pet.name, pet.id);

  // 4. Verify Pet appears in GET /api/pets
  const listPetsRes = await fetch(`${BASE_URL}/api/pets`, {
    headers: { Cookie: cookieHeader },
  });
  assert.equal(listPetsRes.status, 200);
  const listPetsBody = await listPetsRes.json();
  assert.equal(listPetsBody.mode, "supabase");
  assert.ok(
    listPetsBody.pets.some((p) => p.id === pet.id),
    "Newly added pet must be returned by GET /api/pets"
  );
  console.log("[PASS] 3. Pet reflected in GET /api/pets (count:", listPetsBody.pets.length, ")");

  // 5. Add Vaccination -> POST /api/health-records
  const vaxRes = await fetch(`${BASE_URL}/api/health-records`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({
      pet_id: pet.id,
      category: "VACCINATION",
      title: "Rabies Booster QA",
      record_date: "2026-12-28",
      vet_or_clinic_name: "Indiranagar Pet Care Clinic",
      notes: "Supabase E2E check",
    }),
  });
  const vaxBody = await vaxRes.json();
  assert.equal(
    vaxRes.status,
    201,
    `POST /api/health-records failed (${vaxRes.status}): ${JSON.stringify(vaxBody)}`
  );
  assert.equal(vaxBody.mode, "supabase");
  console.log("[PASS] 4. Added Vaccination in Supabase DB:", vaxBody.record.id);

  // 6. Create Reminder -> POST /api/reminders
  const remRes = await fetch(`${BASE_URL}/api/reminders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({
      pet_id: pet.id,
      category: "GROOMING",
      title: "Spa Bath QA",
      due_date: "2027-01-10",
      due_time: "10:30",
      repeat_interval: "MONTHLY",
    }),
  });
  const remBody = await remRes.json();
  assert.equal(
    remRes.status,
    201,
    `POST /api/reminders failed (${remRes.status}): ${JSON.stringify(remBody)}`
  );
  assert.equal(remBody.mode, "supabase");
  console.log("[PASS] 5. Created Reminder in Supabase DB:", remBody.reminder.id);

  // 7. Book Grooming -> POST /api/bookings
  const testDate = new Date(Date.now() + 86400000 * 30).toISOString().split("T")[0];
  const bookRes = await fetch(`${BASE_URL}/api/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieHeader,
    },
    body: JSON.stringify({
      customerId: pet.customer_id,
      petId: pet.id,
      serviceId: "b0000000-0000-0000-0000-000000000001",
      groomerId: "d0000000-0000-0000-0000-000000000001",
      scheduledDate: testDate,
      startTime: "14:00",
      endTime: "15:00",
      petSize: "MEDIUM",
      basePrice: 1200,
      addonsTotal: 0,
      totalAmount: 1200,
      paymentMethod: "UPI",
    }),
  });
  const bookBody = await bookRes.json();
  assert.equal(
    bookRes.status,
    200,
    `POST /api/bookings failed (${bookRes.status}): ${JSON.stringify(bookBody)}`
  );
  assert.equal(bookBody.mode, "supabase");
  assert.equal(bookBody.appointment.status, "PENDING");
  console.log(
    "[PASS] 6. Booked Grooming in Supabase DB:",
    bookBody.appointment.reference_code,
    bookBody.appointment.status
  );

  // 8. View Booking -> GET /api/bookings
  const listBookRes = await fetch(`${BASE_URL}/api/bookings`, {
    headers: { Cookie: cookieHeader },
  });
  assert.equal(listBookRes.status, 200);
  const listBookBody = await listBookRes.json();
  assert.equal(listBookBody.mode, "supabase");
  assert.ok(
    listBookBody.appointments.some((a) => a.id === bookBody.appointment.id),
    "Booked appointment must appear in GET /api/bookings"
  );
  console.log("[PASS] 7. Booking reflected in GET /api/bookings");

  // 9. Pawlix sees the new pet in Supabase mode
  const aiRes = await fetch(`${BASE_URL}/api/ai/assistant`, {
    headers: { Cookie: cookieHeader },
  });
  assert.equal(aiRes.status, 200);
  const aiBody = await aiRes.json();
  assert.ok(
    aiBody.authorizedPets.some((p) => p.id === pet.id),
    "Pawlix must see newly added Supabase pet"
  );
  console.log("[PASS] 8. Pawlix sees newly added Supabase pet");

  // 10. Cleanup test data
  await fetch(`${BASE_URL}/api/bookings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookieHeader },
    body: JSON.stringify({
      id: bookBody.appointment.id,
      status: "CANCELLED",
      reason: "Supabase E2E cleanup",
    }),
  });
  await fetch(`${BASE_URL}/api/health-records/${vaxBody.record.id}`, {
    method: "DELETE",
    headers: { Cookie: cookieHeader },
  });
  await fetch(`${BASE_URL}/api/reminders/${remBody.reminder.id}`, {
    method: "DELETE",
    headers: { Cookie: cookieHeader },
  });
  await fetch(`${BASE_URL}/api/pets/${pet.id}`, {
    method: "DELETE",
    headers: { Cookie: cookieHeader },
  });
  console.log("All Live Supabase E2E checks PASSED!");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});

