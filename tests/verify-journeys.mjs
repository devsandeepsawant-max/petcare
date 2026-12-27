import assert from "node:assert/strict";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3006";

async function loginAs(email, password) {
  const res = await fetch(`${BASE_URL}/api/auth/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "login", email, password }),
  });
  const cookie = res.headers.get("set-cookie")?.split(";")[0] || "";
  const data = await res.json();
  return { status: res.status, cookie, data };
}

async function run() {
  console.log("Running PetCare Companion 5-Journey & RBAC E2E Suite...");

  // JOURNEY A: Pet Parent
  // Register -> Login -> Add Pet -> Add Vaccination -> Create Reminder -> Book Appointment (PENDING) -> View Confirmation
  const uniqueEmail = `parent.qa.${Date.now()}@petcare.demo`;
  const regRes = await fetch(`${BASE_URL}/api/auth/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "register",
      fullName: "QA Pet Parent",
      email: uniqueEmail,
      phone: "+91 98111 22334",
      city: "Bangalore",
      password: "Password123!",
      role: "pet_parent",
    }),
  });
  assert.equal(regRes.status, 200, "Registration should succeed");
  const parentCookie = regRes.headers.get("set-cookie")?.split(";")[0] || "";
  const regData = await regRes.json();
  assert.equal(regData.user.role, "pet_parent");

  // RBAC check: Pet Parent must be redirected away from /provider, /vet, /admin
  for (const restricted of ["/provider", "/vet", "/admin"]) {
    const rbacRes = await fetch(`${BASE_URL}${restricted}`, {
      headers: { Cookie: parentCookie },
      redirect: "manual",
    });
    assert.ok(
      rbacRes.status === 307 || rbacRes.status === 302,
      `Pet Parent accessing ${restricted} should be redirected, got ${rbacRes.status}`
    );
  }
  console.log("[PASS] RBAC: Pet Parent blocked from /provider, /vet, /admin");

  // Add Pet
  const petRes = await fetch(`${BASE_URL}/api/pets`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: parentCookie },
    body: JSON.stringify({
      name: "Coco QA",
      species: "DOG",
      breed: "Poodle",
      size_category: "SMALL",
      weight_kg: 5.5,
      gender: "FEMALE",
      coat_type: "Curly",
      vaccination_status: "UP_TO_DATE",
    }),
  });
  assert.equal(petRes.status, 201);
  const { pet: qaPet } = await petRes.json();

  // Add Vaccination
  const vaxRes = await fetch(`${BASE_URL}/api/health-records`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: parentCookie },
    body: JSON.stringify({
      pet_id: qaPet.id,
      category: "VACCINATION",
      title: "DHPPi Booster",
      record_date: "2026-12-27",
      vet_or_clinic_name: "Dr. Meera Vet Clinic",
    }),
  });
  assert.equal(vaxRes.status, 201);

  // Create Reminder
  const remRes = await fetch(`${BASE_URL}/api/reminders`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: parentCookie },
    body: JSON.stringify({
      pet_id: qaPet.id,
      category: "GROOMING",
      title: "Monthly Coat Trim",
      due_date: "2027-01-20",
      due_time: "11:00",
      repeat_interval: "MONTHLY",
    }),
  });
  assert.equal(remRes.status, 201);

  // Book Appointment -> MUST start as PENDING
  const testDate = new Date(Date.now() + 86400000 * 21).toISOString().split("T")[0];
  const bookRes = await fetch(`${BASE_URL}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: parentCookie },
    body: JSON.stringify({
      customerId: qaPet.customer_id,
      petId: qaPet.id,
      serviceId: "b0000000-0000-0000-0000-000000000001",
      groomerId: "d0000000-0000-0000-0000-000000000001",
      scheduledDate: testDate,
      startTime: "11:00",
      endTime: "12:00",
      petSize: "SMALL",
      basePrice: 800,
      addonsTotal: 0,
      totalAmount: 800,
      paymentMethod: "UPI",
    }),
  });
  assert.equal(bookRes.status, 200);
  const { appointment: newApt } = await bookRes.json();
  assert.equal(
    newApt.status,
    "PENDING",
    "New booking request must start in PENDING status, not CONFIRMED"
  );

  // Pet Parent cannot self-confirm booking
  const selfConfirm = await fetch(`${BASE_URL}/api/bookings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: parentCookie },
    body: JSON.stringify({ id: newApt.id, status: "CONFIRMED" }),
  });
  assert.equal(selfConfirm.status, 403, "Pet Parent cannot confirm their own booking");
  console.log("[PASS] JOURNEY A: Pet Parent workflow & PENDING booking verified");

  // JOURNEY B: Service Provider
  const provLogin = await loginAs("arjun@pawsomecare.com", "Provider@123");
  assert.equal(provLogin.status, 200);
  const provPage = await fetch(`${BASE_URL}/provider`, {
    headers: { Cookie: provLogin.cookie },
    redirect: "manual",
  });
  assert.equal(provPage.status, 200, "Provider can access /provider");

  const provConfirm = await fetch(`${BASE_URL}/api/bookings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: provLogin.cookie },
    body: JSON.stringify({ id: newApt.id, status: "CONFIRMED" }),
  });
  assert.equal(provConfirm.status, 200);
  const { appointment: confirmedApt } = await provConfirm.json();
  assert.equal(confirmedApt.status, "CONFIRMED");

  const provComplete = await fetch(`${BASE_URL}/api/bookings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: provLogin.cookie },
    body: JSON.stringify({ id: newApt.id, status: "COMPLETED" }),
  });
  assert.equal(provComplete.status, 200);

  // Invalid transition: COMPLETED -> PENDING must fail
  const invalidTrans = await fetch(`${BASE_URL}/api/bookings`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: provLogin.cookie },
    body: JSON.stringify({ id: newApt.id, status: "PENDING" }),
  });
  assert.equal(invalidTrans.status, 400);
  console.log("[PASS] JOURNEY B: Service Provider confirm, complete & state machine verified");

  // JOURNEY C: Veterinarian
  const vetLogin = await loginAs("dr.meera@indiranagarvet.demo", "VetCare@123");
  assert.equal(vetLogin.status, 200);
  const vetPage = await fetch(`${BASE_URL}/vet`, {
    headers: { Cookie: vetLogin.cookie },
    redirect: "manual",
  });
  assert.equal(vetPage.status, 200, "Veterinarian can access /vet");

  const vetConsult = await fetch(`${BASE_URL}/api/health-records`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: vetLogin.cookie },
    body: JSON.stringify({
      pet_id: qaPet.id,
      category: "VET_CONSULTATION",
      title: "Post-Grooming Skin Check",
      record_date: "2026-12-27",
      vet_or_clinic_name: "Dr. Meera Nair",
      notes: "Healthy coat and skin.",
    }),
  });
  assert.equal(vetConsult.status, 201, "Vet can add clinical consultation to authorised pet");
  console.log("[PASS] JOURNEY C: Veterinarian portal & clinical record verified");

  // JOURNEY D: Admin
  const adminLogin = await loginAs("admin@petcarecompanion.in", "Admin@123");
  assert.equal(adminLogin.status, 200);
  const adminPage = await fetch(`${BASE_URL}/admin`, {
    headers: { Cookie: adminLogin.cookie },
    redirect: "manual",
  });
  assert.equal(adminPage.status, 200, "Admin can access /admin");
  const adminBookings = await fetch(`${BASE_URL}/api/bookings?scope=all`, {
    headers: { Cookie: adminLogin.cookie },
  });
  assert.equal(adminBookings.status, 200);
  console.log("[PASS] JOURNEY D: Admin dashboard & booking visibility verified");

  // JOURNEY E: Pawlix (as Pet Parent with their own authorised pet Coco QA)
  const pawlixCtx = await fetch(`${BASE_URL}/api/ai/assistant`, {
    headers: { Cookie: parentCookie },
  });
  assert.equal(pawlixCtx.status, 200);
  const ctxData = await pawlixCtx.json();
  assert.ok(
    ctxData.authorizedPets.some((p) => p.id === qaPet.id),
    "Pawlix must return the authenticated Pet Parent's authorised pets"
  );

  const pawlixVax = await fetch(`${BASE_URL}/api/ai/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: parentCookie },
    body: JSON.stringify({
      message: "Explain Coco QA's vaccination schedule",
      petId: qaPet.id,
    }),
  });
  assert.equal(pawlixVax.status, 200);
  const vaxReply = await pawlixVax.json();
  assert.ok(vaxReply.reply.includes("DHPPi Booster"));

  const pawlixOOS = await fetch(`${BASE_URL}/api/ai/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: parentCookie },
    body: JSON.stringify({
      message: "Who won the World Cup?",
      petId: qaPet.id,
    }),
  });
  assert.equal(pawlixOOS.status, 200);
  const oosReply = await pawlixOOS.json();
  assert.equal(oosReply.intent, "GENERAL_OUT_OF_SCOPE");
  console.log("[PASS] JOURNEY E: Pawlix pet context, vaccination & out-of-scope safety verified");

  // Cleanup QA pet
  await fetch(`${BASE_URL}/api/pets/${qaPet.id}`, {
    method: "DELETE",
    headers: { Cookie: parentCookie },
  });
  console.log("All 5 Journeys & RBAC E2E tests PASSED!");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});

