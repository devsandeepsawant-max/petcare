"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { Pet, PetSize, PetSpecies } from "@/lib/types";
import { ArrowLeft, Save, ShieldCheck, Upload } from "lucide-react";

export default function NewPetPage() {
  const router = useRouter();
  const session = globalStore.getSession();
  const customer =
    globalStore.getCustomerByUserId(session.userId) ||
    globalStore.getCustomers()[0];

  const [name, setName] = useState("");
  const [species, setSpecies] = useState<PetSpecies>("DOG");
  const [breed, setBreed] = useState("");
  const [dob, setDob] = useState("");
  const [sizeCategory, setSizeCategory] = useState<PetSize>("SMALL");
  const [weightKg, setWeightKg] = useState("6.0");
  const [gender, setGender] = useState<"MALE" | "FEMALE">("MALE");
  const [bloodGroup, setBloodGroup] = useState("");
  const [microchipId, setMicrochipId] = useState("");
  const [coatType, setCoatType] = useState("Short / Smooth");
  const [allergies, setAllergies] = useState("");
  const [existingConditions, setExistingConditions] = useState("");
  const [temperament, setTemperament] = useState("Friendly & relaxed");
  const [handlingNotes, setHandlingNotes] = useState("");
  const [emergencyContact, setEmergencyContact] = useState(
    customer.emergency_contact || ""
  );
  const [vaccinationStatus, setVaccinationStatus] = useState<
    "UP_TO_DATE" | "EXPIRED" | "NOT_DECLARED"
  >("UP_TO_DATE");
  const [photoUrl, setPhotoUrl] = useState(
    "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=400"
  );
  const [uploadError, setUploadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError("");
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("bucket", "pet-photos");

    try {
      const res = await fetch("/api/storage/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Upload failed.");
        return;
      }
      setPhotoUrl(data.url);
    } catch {
      setUploadError("Failed to upload photo.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    if (!name.trim() || !breed.trim()) {
      setSubmitError("Please enter both your pet's name and breed.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/pets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          species,
          breed: breed.trim(),
          date_of_birth: dob || undefined,
          size_category: sizeCategory,
          weight_kg: parseFloat(weightKg) || 5,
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
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setSubmitError(data.error || "Failed to save pet profile.");
      }
    } catch {
      setSubmitError("Network error while saving pet profile.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 lg:py-14 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <Link
            href="/account/pets"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to My Pets</span>
          </Link>

          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-soft space-y-6">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
                Create Digital Pet Profile
              </h1>
              <p className="text-xs text-slate-500">
                Store medical identifiers, allergies, emergency contacts, and care preferences in one place.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Profile Photo Upload */}
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <img
                  src={photoUrl}
                  alt="Pet preview"
                  className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                />
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-800 block">
                    Pet Profile Photo
                  </label>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-teal-600" />
                    <span>Upload Image (Max 5MB)</span>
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

              {/* Basics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Pet Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Milo"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Species *
                  </label>
                  <select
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
                  <label className="text-xs font-semibold text-slate-700">
                    Breed *
                  </label>
                  <input
                    type="text"
                    required
                    value={breed}
                    onChange={(e) => setBreed(e.target.value)}
                    placeholder="e.g. Shih Tzu, Persian"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {/* Size, Weight, Gender, DOB */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Size *
                  </label>
                  <select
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
                  <label className="text-xs font-semibold text-slate-700">
                    Weight (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Gender *
                  </label>
                  <select
                    value={gender}
                    onChange={(e) =>
                      setGender(e.target.value as "MALE" | "FEMALE")
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {/* Medical Identifiers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Blood Group (Optional)
                  </label>
                  <input
                    type="text"
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    placeholder="e.g. DEA 1.1+"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Microchip ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={microchipId}
                    onChange={(e) => setMicrochipId(e.target.value)}
                    placeholder="e.g. IN-9001180023451"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Emergency Contact
                  </label>
                  <input
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="+91 98765 11112"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              {/* Health & Handling */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Known Allergies
                  </label>
                  <input
                    type="text"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    placeholder="e.g. Chicken protein, scented shampoos"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Existing Medical Conditions
                  </label>
                  <input
                    type="text"
                    value={existingConditions}
                    onChange={(e) => setExistingConditions(e.target.value)}
                    placeholder="e.g. Mild seasonal ear sensitivity"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Coat Type
                  </label>
                  <input
                    type="text"
                    value={coatType}
                    onChange={(e) => setCoatType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Temperament
                  </label>
                  <input
                    type="text"
                    value={temperament}
                    onChange={(e) => setTemperament(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Special Handling Instructions
                </label>
                <textarea
                  rows={2}
                  value={handlingNotes}
                  onChange={(e) => setHandlingNotes(e.target.value)}
                  placeholder="e.g. Sensitive around back paws, prefer towel drying..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                ></textarea>
              </div>

              {/* Vaccination Status */}
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-teal-700" />
                  <span className="text-sm font-bold text-slate-900">
                    Vaccination Status
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer">
                    <input
                      type="radio"
                      name="vaccine"
                      checked={vaccinationStatus === "UP_TO_DATE"}
                      onChange={() => setVaccinationStatus("UP_TO_DATE")}
                    />
                    <span>Up to Date</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer">
                    <input
                      type="radio"
                      name="vaccine"
                      checked={vaccinationStatus === "NOT_DECLARED"}
                      onChange={() => setVaccinationStatus("NOT_DECLARED")}
                    />
                    <span>Not Declared</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-white cursor-pointer">
                    <input
                      type="radio"
                      name="vaccine"
                      checked={vaccinationStatus === "EXPIRED"}
                      onChange={() => setVaccinationStatus("EXPIRED")}
                    />
                    <span>Due / Expired</span>
                  </label>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700"
                >
                  {submitError}
                </div>
              )}

              <div className="pt-2 flex justify-end gap-3">
                <Link
                  href="/account/pets"
                  className="px-6 py-3 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-8 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-semibold text-sm shadow-soft transition-colors flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? "Saving..." : "Save Pet Profile"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
