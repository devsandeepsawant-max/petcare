"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import globalStore from "@/lib/data/store";
import { Pet, PetSize, PetSpecies } from "@/lib/types";
import { Save, Trash2, Upload, ShieldCheck, PawPrint } from "lucide-react";

export default function EditPetPage() {
  const params = useParams();
  const router = useRouter();
  const petId = params?.id as string;

  const [pet, setPet] = useState<Pet | null>(null);
  const [name, setName] = useState("");
  const [species, setSpecies] = useState<PetSpecies>("DOG");
  const [breed, setBreed] = useState("");
  const [dob, setDob] = useState("");
  const [sizeCategory, setSizeCategory] = useState<PetSize>("SMALL");
  const [weightKg, setWeightKg] = useState("5");
  const [gender, setGender] = useState<"MALE" | "FEMALE">("MALE");
  const [bloodGroup, setBloodGroup] = useState("");
  const [microchipId, setMicrochipId] = useState("");
  const [coatType, setCoatType] = useState("");
  const [allergies, setAllergies] = useState("");
  const [existingConditions, setExistingConditions] = useState("");
  const [temperament, setTemperament] = useState("");
  const [handlingNotes, setHandlingNotes] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [vaccinationStatus, setVaccinationStatus] = useState<
    "UP_TO_DATE" | "EXPIRED" | "NOT_DECLARED"
  >("UP_TO_DATE");
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploadError, setUploadError] = useState("");

  useEffect(() => {
    let active = true;
    const applyPet = (p: Pet) => {
      setPet(p);
      setName(p.name);
      setSpecies(p.species || "DOG");
      setBreed(p.breed);
      setDob(p.date_of_birth || "");
      setSizeCategory(p.size_category);
      setWeightKg(p.weight_kg.toString());
      setGender(p.gender);
      setBloodGroup(p.blood_group || "");
      setMicrochipId(p.microchip_id || "");
      setCoatType(p.coat_type);
      setAllergies(p.allergies || "");
      setExistingConditions(p.existing_conditions || "");
      setTemperament(p.temperament);
      setHandlingNotes(p.special_handling_notes || "");
      setEmergencyContact(p.emergency_contact || "");
      setVaccinationStatus(p.vaccination_status);
      setPhotoUrl(
        p.photo_url ||
          "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=400"
      );
    };

    const local = globalStore.getPetById(petId);
    if (local) applyPet(local);

    fetch(`/api/pets/${petId}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.pet) applyPet(data.pet);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [petId]);

  if (!pet) {
    return (
      <>
        <Navbar />
        <main id="main-content" className="flex-1 py-16 text-center text-sm text-slate-500">
          Loading pet profile...
        </main>
        <Footer />
      </>
    );
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError("");
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Only image files (JPG, PNG, WEBP) are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image size must be under 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/pets/${pet.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        species,
        breed,
        date_of_birth: dob || undefined,
        size_category: sizeCategory,
        weight_kg: parseFloat(weightKg) || pet.weight_kg,
        gender,
        blood_group: bloodGroup || undefined,
        microchip_id: microchipId || undefined,
        coat_type: coatType,
        allergies: allergies || undefined,
        existing_conditions: existingConditions || undefined,
        temperament,
        special_handling_notes: handlingNotes || undefined,
        emergency_contact: emergencyContact || undefined,
        vaccination_status: vaccinationStatus,
        photo_url: photoUrl,
      }),
    });
    if (res.ok) {
      router.push("/account/pets");
    } else {
      const data = await res.json();
      alert(data.error || "Failed to update pet.");
    }
  };

  const handleDelete = async () => {
    if (
      !confirm(
        `Are you sure you want to remove ${pet.name}'s profile? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/pets/${pet.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/account/pets");
    } else {
      const data = await res.json();
      alert(data.error || "Failed to delete pet.");
    }
  };

  return (
    <>
      <Navbar />

      <main id="main-content" className="flex-1 py-10 lg:py-14 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <PageHeader
            backHref="/account/pets"
            backLabel="Back to My Pets"
            title={`Edit Pet Profile: ${pet.name}`}
            subtitle="Keep medical identifiers, allergies, and caregiver instructions up to date."
            icon={PawPrint}
            actions={
              <Button variant="danger" size="sm" type="button" onClick={handleDelete}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Pet</span>
              </Button>
            }
          />

          <Card className="p-6 sm:p-8">
            <form onSubmit={handleUpdate} className="space-y-5">
              {/* Photo */}
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <img
                  src={photoUrl}
                  alt={pet.name}
                  className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                />
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-slate-800 block">
                    Profile Photo
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-teal-600" />
                    <span>Change Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  {uploadError && (
                    <p className="text-[11px] text-rose-600">{uploadError}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label htmlFor="pet-name" className="text-xs font-semibold text-slate-700">
                    Pet Name *
                  </label>
                  <input
                    id="pet-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pet-species" className="text-xs font-semibold text-slate-700">
                    Species *
                  </label>
                  <select
                    id="pet-species"
                    value={species}
                    onChange={(e) => setSpecies(e.target.value as PetSpecies)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="DOG">Dog</option>
                    <option value="CAT">Cat</option>
                    <option value="BIRD">Bird</option>
                    <option value="RABBIT">Rabbit</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="pet-breed" className="text-xs font-semibold text-slate-700">
                    Breed *
                  </label>
                  <input
                    id="pet-breed"
                    type="text"
                    required
                    value={breed}
                    onChange={(e) => setBreed(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label htmlFor="pet-size" className="text-xs font-semibold text-slate-700">
                    Size
                  </label>
                  <select
                    id="pet-size"
                    value={sizeCategory}
                    onChange={(e) => setSizeCategory(e.target.value as PetSize)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="SMALL">Small (&lt;10 kg)</option>
                    <option value="MEDIUM">Medium (10-25 kg)</option>
                    <option value="LARGE">Large (25+ kg)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="pet-weight" className="text-xs font-semibold text-slate-700">
                    Weight (kg)
                  </label>
                  <input
                    id="pet-weight"
                    type="number"
                    step="0.5"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pet-gender" className="text-xs font-semibold text-slate-700">
                    Gender
                  </label>
                  <select
                    id="pet-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value as "MALE" | "FEMALE")}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="pet-dob" className="text-xs font-semibold text-slate-700">
                    Date of Birth
                  </label>
                  <input
                    id="pet-dob"
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label htmlFor="pet-blood" className="text-xs font-semibold text-slate-700">
                    Blood Group
                  </label>
                  <input
                    id="pet-blood"
                    type="text"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pet-chip" className="text-xs font-semibold text-slate-700">
                    Microchip ID
                  </label>
                  <input
                    id="pet-chip"
                    type="text"
                    value={microchipId}
                    onChange={(e) => setMicrochipId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pet-emergency" className="text-xs font-semibold text-slate-700">
                    Emergency Contact
                  </label>
                  <input
                    id="pet-emergency"
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="pet-allergies" className="text-xs font-semibold text-slate-700">
                    Allergies
                  </label>
                  <input
                    id="pet-allergies"
                    type="text"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="pet-conditions" className="text-xs font-semibold text-slate-700">
                    Existing Medical Conditions
                  </label>
                  <input
                    id="pet-conditions"
                    type="text"
                    value={existingConditions}
                    onChange={(e) => setExistingConditions(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="pet-notes" className="text-xs font-semibold text-slate-700">
                  Special Handling Notes
                </label>
                <textarea
                  id="pet-notes"
                  rows={3}
                  value={handlingNotes}
                  onChange={(e) => setHandlingNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                ></textarea>
              </div>

              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                  Vaccination Status
                </span>
                <select
                  aria-label="Vaccination Status"
                  value={vaccinationStatus}
                  onChange={(e) =>
                    setVaccinationStatus(
                      e.target.value as "UP_TO_DATE" | "EXPIRED" | "NOT_DECLARED"
                    )
                  }
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs bg-white font-semibold"
                >
                  <option value="UP_TO_DATE">Up to Date</option>
                  <option value="NOT_DECLARED">Not Declared</option>
                  <option value="EXPIRED">Due / Expired</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <Link
                  href="/account/pets"
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </Link>
                <Button type="submit">
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </main>

      <Footer />
    </>
  );
}
