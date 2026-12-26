import { NextRequest, NextResponse } from "next/server";
import globalStore from "@/lib/data/store";

const SAFETY_SYSTEM_PROMPT = `You are PetCare Companion AI, a helpful pet-care information assistant.
STRICT SAFETY RULES:
1. NEVER diagnose any disease or medical condition.
2. NEVER prescribe medication or recommend changing medicine dosage.
3. NEVER fabricate pet medical history — only cite facts explicitly provided in the Pet Context below.
4. Clearly distinguish "Stored Pet Records" from "General Educational Guidance".
5. Always recommend consulting a licensed veterinarian for any medical concern.
6. If the user describes emergency symptoms (breathing trouble, seizures, poisoning, severe bleeding, collapse), advise IMMEDIATE emergency veterinary attention.`;

export async function POST(req: NextRequest) {
  try {
    const { message, petId } = await req.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required." },
        { status: 400 }
      );
    }

    const pets = globalStore.getAllPets();
    const selectedPet = petId
      ? pets.find((p) => p.id === petId) || pets[0]
      : pets[0];

    const records = selectedPet
      ? globalStore.getHealthRecords({ petId: selectedPet.id })
      : [];
    const reminders = selectedPet
      ? globalStore.getReminders({ petId: selectedPet.id })
      : [];

    const petContext = selectedPet
      ? {
          name: selectedPet.name,
          species: selectedPet.species,
          breed: selectedPet.breed,
          weight_kg: selectedPet.weight_kg,
          allergies: selectedPet.allergies || "None recorded",
          existing_conditions: selectedPet.existing_conditions || "None recorded",
          vaccination_status: selectedPet.vaccination_status,
          health_records: records.map((r) => ({
            date: r.record_date,
            category: r.category,
            title: r.title,
            clinic: r.vet_or_clinic_name,
            notes: r.notes,
            next_due: r.next_due_date,
          })),
          reminders: reminders.map((rem) => ({
            title: rem.title,
            category: rem.category,
            due_date: rem.due_date,
            status: rem.status,
          })),
        }
      : null;

    const apiKey = process.env.OPENAI_API_KEY;

    // Live OpenAI API integration when server-side key is configured
    if (apiKey) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.3,
          messages: [
            {
              role: "system",
              content: `${SAFETY_SYSTEM_PROMPT}\n\nAUTHORISED PET CONTEXT:\n${JSON.stringify(
                petContext,
                null,
                2
              )}`,
            },
            { role: "user", content: message },
          ],
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const reply =
          data.choices?.[0]?.message?.content ||
          "I could not generate a response right now. Please consult your veterinarian for medical questions.";
        return NextResponse.json({
          reply,
          isDemoMode: false,
          petName: selectedPet?.name,
        });
      }
    }

    // Clearly-labelled Demo Assistant fallback when OPENAI_API_KEY is not configured
    const lower = message.toLowerCase();
    let reply = "";

    const emergencyKeywords = [
      "bleeding",
      "seizure",
      "poison",
      "breathe",
      "breathing",
      "unconscious",
      "collapsed",
      "vomiting blood",
    ];
    if (emergencyKeywords.some((k) => lower.includes(k))) {
      reply =
        "⚠️ **URGENT SAFETY NOTICE:** The symptoms you mentioned may indicate a veterinary emergency. Please contact an emergency veterinary clinic or animal hospital **immediately**.\n\nYou can find nearby clinics in our **Marketplace (/marketplace?category=VETERINARY_CLINIC)**.";
    } else if (!selectedPet) {
      reply =
        "**Demo Assistant (No Live AI Key Configured):** Please add a pet profile first so I can summarise stored health records and reminders.";
    } else if (lower.includes("vaccin")) {
      const vax = records.filter((r) => r.category === "VACCINATION");
      reply = `**Stored Pet Records for ${selectedPet.name}:**\n• Vaccination Status: ${selectedPet.vaccination_status}\n${
        vax.length > 0
          ? vax
              .map(
                (v) =>
                  `• ${v.title} on ${v.record_date}${
                    v.next_due_date ? ` (Next due: ${v.next_due_date})` : ""
                  }`
              )
              .join("\n")
          : "• No vaccination records logged yet."
      }\n\n**General Educational Guidance:** Keep vaccination certificates accessible for boarding and grooming visits. Always confirm booster schedules with your licensed veterinarian.`;
    } else if (lower.includes("remind") || lower.includes("due") || lower.includes("overdue")) {
      const active = reminders.filter((r) => r.status !== "COMPLETED");
      reply = `**Stored Reminders for ${selectedPet.name}:**\n${
        active.length > 0
          ? active
              .map(
                (r) =>
                  `• [${r.status}] ${r.title} — Due ${r.due_date} (${r.category})`
              )
              .join("\n")
          : "• All reminders are currently completed!"
      }\n\nYou can mark these done or snooze them in **Smart Reminders**.`;
    } else if (lower.includes("vet") || lower.includes("question") || lower.includes("prepare")) {
      reply = `**Suggested Vet Consultation Checklist for ${selectedPet.name} (${selectedPet.breed}):**\n1. Review recorded allergies: *${selectedPet.allergies || "None"}*.\n2. Discuss existing notes: *${selectedPet.existing_conditions || "Routine wellness"}*.\n3. Confirm next due dates for vaccinations and deworming.\n4. Ask about coat/skin care and weight management (current weight: ${selectedPet.weight_kg} kg).\n\n*Note: I cannot diagnose or prescribe — please share your full Health Timeline with your veterinarian during the visit.*`;
    } else if (lower.includes("service") || lower.includes("groom") || lower.includes("clinic")) {
      reply = `**Relevant Services in PetCare Companion:**\n• **Pawsome Grooming Studio** (Bangalore) — Fear-free grooming from ₹799.\n• **Indiranagar Pet Wellness & Vet Clinic** — Consultations from ₹600.\n• **Happy Tails Homestay** — Cage-free boarding from ₹1,200.\n\nVisit **/marketplace** to filter by city and category.`;
    } else {
      reply = `**Stored Summary for ${selectedPet.name} (${selectedPet.species} • ${selectedPet.breed}, ${selectedPet.weight_kg} kg):**\n• Health Records Logged: ${records.length}\n• Active/Overdue Reminders: ${reminders.filter((r) => r.status !== "COMPLETED").length}\n• Known Allergies: ${selectedPet.allergies || "None recorded"}\n\n**General Educational Guidance:** Ask me about *${selectedPet.name}'s vaccination history*, *upcoming reminders*, *vet visit preparation*, or *finding nearby services*. For any medical concern, always consult a licensed veterinarian.`;
    }

    return NextResponse.json({
      reply,
      isDemoMode: true,
      petName: selectedPet?.name,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Assistant error." },
      { status: 500 }
    );
  }
}

