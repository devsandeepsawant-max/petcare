import assert from "node:assert/strict";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3006";

async function run() {
  console.log("Running Full-Stack All-Modules E2E Suite...");

  // 1. Page routes smoke check (200 OK)
  const pages = [
    "/",
    "/services",
    "/pricing",
    "/about",
    "/contact",
    "/booking",
    "/login",
    "/register",
    "/account",
    "/account/pets",
    "/account/pets/new",
    "/account/health",
    "/account/reminders",
    "/account/timeline",
    "/account/bookings",
    "/account/profile",
    "/assistant",
    "/marketplace",
    "/admin",
    "/groomer",
    "/provider",
  ];

  for (const p of pages) {
    const res = await fetch(`${BASE_URL}${p}`);
    assert.equal(res.status, 200, `Page ${p} should return 200, got ${res.status}`);
  }
  console.log(`[PASS] 1. All ${pages.length} application routes returned 200 OK`);

  // 2. Pets CRUD (Create -> Read -> Read by ID -> Update)
  const createPetRes = await fetch(`${BASE_URL}/api/pets`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Simba E2E",
      species: "DOG",
      breed: "Beagle",
      size_category: "MEDIUM",
      weight_kg: 11.5,
      gender: "MALE",
      coat_type: "Short / Smooth",
      vaccination_status: "UP_TO_DATE",
    }),
  });
  assert.equal(createPetRes.status, 201, "POST /api/pets should return 201");
  const { pet: createdPet } = await createPetRes.json();
  assert.ok(createdPet?.id, "Created pet must have an id");

  const listPetsRes = await fetch(`${BASE_URL}/api/pets`);
  assert.equal(listPetsRes.status, 200);
  const { pets } = await listPetsRes.json();
  assert.ok(
    pets.some((p) => p.id === createdPet.id),
    "Newly created pet must appear in GET /api/pets"
  );

  const getPetRes = await fetch(`${BASE_URL}/api/pets/${createdPet.id}`);
  assert.equal(getPetRes.status, 200, "GET /api/pets/[id] should return 200");

  const patchPetRes = await fetch(`${BASE_URL}/api/pets/${createdPet.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ weight_kg: 12.2 }),
  });
  assert.equal(patchPetRes.status, 200, "PATCH /api/pets/[id] should return 200");
  console.log(`[PASS] 2. Pets CRUD verified (created & updated ${createdPet.id})`);

  // 3. Health Records CRUD for the newly created pet
  const createHrRes = await fetch(`${BASE_URL}/api/health-records`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pet_id: createdPet.id,
      category: "MEDICAL_REPORT",
      title: "Annual Blood Panel Report",
      record_date: "2026-12-27",
      vet_or_clinic_name: "Paws & Claws Vet Clinic",
      notes: "All blood counts normal",
    }),
  });
  assert.equal(createHrRes.status, 201, "POST /api/health-records should return 201");
  const { record: createdHr } = await createHrRes.json();

  const listHrRes = await fetch(
    `${BASE_URL}/api/health-records?petId=${encodeURIComponent(createdPet.id)}&category=ALL`
  );
  assert.equal(listHrRes.status, 200);
  const { records } = await listHrRes.json();
  assert.ok(
    records.some((r) => r.id === createdHr.id),
    "Created health report must appear in GET /api/health-records"
  );

  const patchHrRes = await fetch(`${BASE_URL}/api/health-records/${createdHr.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ notes: "Updated vet note" }),
  });
  assert.equal(patchHrRes.status, 200);
  console.log(`[PASS] 3. Health Records CRUD verified for new pet (${createdHr.id})`);

  // 4. Reminders CRUD for the newly created pet
  const createRemRes = await fetch(`${BASE_URL}/api/reminders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pet_id: createdPet.id,
      category: "VACCINATION",
      title: "Booster Shot",
      due_date: "2027-01-15",
      due_time: "10:00",
      repeat_interval: "YEARLY",
    }),
  });
  assert.equal(createRemRes.status, 201);
  const { reminder: createdRem } = await createRemRes.json();

  const patchRemRes = await fetch(`${BASE_URL}/api/reminders/${createdRem.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "COMPLETED" }),
  });
  assert.equal(patchRemRes.status, 200);
  console.log(`[PASS] 4. Reminders CRUD verified (${createdRem.id})`);

  // 5. Availability, Booking & Cancellation for the newly created pet
  const testDate = new Date(Date.now() + 86400000 * 14).toISOString().split("T")[0];
  const availRes = await fetch(
    `${BASE_URL}/api/availability?date=${testDate}&duration=60`
  );
  assert.equal(availRes.status, 200);

  const bookRes = await fetch(`${BASE_URL}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerId: createdPet.customer_id,
      petId: createdPet.id,
      serviceId: "b0000000-0000-0000-0000-000000000001",
      groomerId: "d0000000-0000-0000-0000-000000000001",
      scheduledDate: testDate,
      startTime: "15:00",
      endTime: "16:00",
      petSize: "MEDIUM",
      basePrice: 1200,
      addonsTotal: 0,
      totalAmount: 1200,
      paymentMethod: "UPI",
    }),
  });
  assert.equal(bookRes.status, 200);
  const { appointment } = await bookRes.json();
  assert.ok(appointment?.id);

  const listBookingsRes = await fetch(`${BASE_URL}/api/bookings`);
  assert.equal(listBookingsRes.status, 200);
  const { appointments } = await listBookingsRes.json();
  assert.ok(appointments.some((a) => a.id === appointment.id));

  const cancelRes = await fetch(`${BASE_URL}/api/bookings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id: appointment.id,
      status: "CANCELLED",
      reason: "E2E test cleanup",
    }),
  });
  assert.equal(cancelRes.status, 200);
  console.log(`[PASS] 5. Availability, Booking & Cancellation verified (${appointment.reference_code})`);

  // 6. Cleanup test records & pet
  await fetch(`${BASE_URL}/api/health-records/${createdHr.id}`, { method: "DELETE" });
  await fetch(`${BASE_URL}/api/reminders/${createdRem.id}`, { method: "DELETE" });
  const delPetRes = await fetch(`${BASE_URL}/api/pets/${createdPet.id}`, {
    method: "DELETE",
  });
  assert.equal(delPetRes.status, 200);
  console.log("[PASS] 6. Cleanup completed. All module E2E checks PASSED!");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});

