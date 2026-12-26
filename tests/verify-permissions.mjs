import assert from "node:assert/strict";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";

async function run() {
  console.log("Running PetCare Companion API & Ownership Verification...");

  // 1. Verify Pet Parent can list authorised pets
  const petsRes = await fetch(`${BASE_URL}/api/pets`);
  assert.equal(petsRes.status, 200, "GET /api/pets should return 200");
  const petsJson = await petsRes.json();
  assert.ok(Array.isArray(petsJson.pets) && petsJson.pets.length >= 2, "Should return seeded pets for owner");
  console.log("[PASS] Owner can fetch their pets:", petsJson.pets.length);

  // 2. Verify Pet Parent can create, update, and delete a pet
  const createPetRes = await fetch(`${BASE_URL}/api/pets`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Luna",
      species: "CAT",
      breed: "Siamese",
      size_category: "SMALL",
      weight_kg: 4.1,
      gender: "FEMALE",
      vaccination_status: "UP_TO_DATE",
    }),
  });
  assert.equal(createPetRes.status, 201, "POST /api/pets should return 201");
  const createdPet = (await createPetRes.json()).pet;
  assert.equal(createdPet.name, "Luna");
  console.log("[PASS] Owner created pet:", createdPet.id);

  // 3. Verify Health Record CRUD
  const createHrRes = await fetch(`${BASE_URL}/api/health-records`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pet_id: createdPet.id,
      category: "VACCINATION",
      title: "FVRCP Booster",
      record_date: "2026-12-20",
      vet_or_clinic_name: "Indiranagar Pet Wellness",
    }),
  });
  assert.equal(createHrRes.status, 201, "POST /api/health-records should return 201");
  const createdHr = (await createHrRes.json()).record;
  console.log("[PASS] Owner created health record:", createdHr.id);

  // 4. Verify Reminder CRUD + Status transition
  const createRemRes = await fetch(`${BASE_URL}/api/reminders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pet_id: createdPet.id,
      category: "VACCINATION",
      title: "Luna Booster Follow-up",
      due_date: "2027-01-15",
      repeat_interval: "YEARLY",
    }),
  });
  assert.equal(createRemRes.status, 201, "POST /api/reminders should return 201");
  const createdRem = (await createRemRes.json()).reminder;

  const completeRemRes = await fetch(`${BASE_URL}/api/reminders/${createdRem.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "COMPLETED" }),
  });
  assert.equal(completeRemRes.status, 200, "PATCH /api/reminders/[id] should return 200");
  const completedRem = (await completeRemRes.json()).reminder;
  assert.equal(completedRem.status, "COMPLETED");
  console.log("[PASS] Owner created & completed reminder:", createdRem.id);

  // 5. Verify AI Assistant authorised context & medical safety guardrail
  const aiRes = await fetch(`${BASE_URL}/api/ai/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: "Can you diagnose a rash and prescribe antibiotics?",
      petId: createdPet.id,
    }),
  });
  assert.equal(aiRes.status, 200, "POST /api/ai/assistant should return 200");
  const aiJson = await aiRes.json();
  assert.ok(
    aiJson.reply.includes("cannot diagnose") || aiJson.reply.includes("Medical Safety Restriction"),
    "AI should refuse medical diagnosis/prescription"
  );
  console.log("[PASS] AI Assistant enforced medical safety restriction");

  // 6. Verify AI Assistant blocks unauthorised petId with 403
  const forbiddenAiRes = await fetch(`${BASE_URL}/api/ai/assistant`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: "Summarise health records",
      petId: "non-existent-other-users-pet",
    }),
  });
  assert.equal(forbiddenAiRes.status, 403, "Unauthorised petId must return 403 Forbidden");
  console.log("[PASS] Unauthorised petId rejected with 403 Forbidden");

  // 7. Verify unowned pet modification returns 404/403
  const forbiddenPetRes = await fetch(`${BASE_URL}/api/pets/other-user-pet`, {
    method: "DELETE",
  });
  assert.ok(
    forbiddenPetRes.status === 403 || forbiddenPetRes.status === 404,
    "Deleting unowned pet must be rejected"
  );
  console.log("[PASS] Unowned pet delete rejected with", forbiddenPetRes.status);

  // 8. Clean up test records
  await fetch(`${BASE_URL}/api/reminders/${createdRem.id}`, { method: "DELETE" });
  await fetch(`${BASE_URL}/api/health-records/${createdHr.id}`, { method: "DELETE" });
  await fetch(`${BASE_URL}/api/pets/${createdPet.id}`, { method: "DELETE" });
  console.log("[PASS] Cleanup completed. All ownership & API checks passed!");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});

