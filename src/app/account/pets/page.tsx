"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { Pet, PetCaregiver } from "@/lib/types";
import {
  Plus,
  ShieldCheck,
  ArrowLeft,
  Users,
  Trash2,
  Activity,
  FileText,
} from "lucide-react";

export default function PetsListPage() {
  const session = globalStore.getSession();
  const customer =
    globalStore.getCustomerByUserId(session.userId) ||
    globalStore.getCustomers()[0];
  const [pets, setPets] = useState<Pet[]>(() =>
    globalStore.getPetsByCustomerId(customer.id)
  );
  const [caregivers, setCaregivers] = useState<PetCaregiver[]>(
    globalStore.getCaregivers()
  );

  useEffect(() => {
    fetch("/api/pets", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.pets) setPets(data.pets);
      })
      .catch(() => {});
  }, []);

  const [sharePetId, setSharePetId] = useState<string | null>(null);
  const [cgName, setCgName] = useState("");
  const [cgEmail, setCgEmail] = useState("");
  const [cgRole, setCgRole] = useState<PetCaregiver["relationship"]>("FAMILY");
  const [cgAccess, setCgAccess] =
    useState<PetCaregiver["access_level"]>("VIEW_SUMMARY");

  const handleAddCaregiver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sharePetId || !cgName || !cgEmail) return;
    globalStore.saveCaregiver({
      id: `cg-${Date.now()}`,
      pet_id: sharePetId,
      owner_id: session.userId,
      caregiver_name: cgName,
      caregiver_email: cgEmail,
      relationship: cgRole,
      access_level: cgAccess,
      is_active: true,
      created_at: new Date().toISOString(),
    });
    setCaregivers([...globalStore.getCaregivers()]);
    setSharePetId(null);
    setCgName("");
    setCgEmail("");
  };

  const handleRemoveCaregiver = (id: string) => {
    globalStore.removeCaregiver(id);
    setCaregivers([...globalStore.getCaregivers()]);
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 lg:py-14 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Link
                href="/account"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Dashboard</span>
              </Link>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
                Digital Pet Profiles ({pets.length})
              </h1>
            </div>

            <Link
              href="/account/pets/new"
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-soft transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Pet</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {pets.map((pet) => {
              const petCaregivers = caregivers.filter(
                (c) => c.pet_id === pet.id
              );

              return (
                <div
                  key={pet.id}
                  className="bg-white rounded-3xl p-6 border border-slate-200 shadow-soft space-y-4 hover:shadow-hover transition-all"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={
                        pet.photo_url ||
                        "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=300"
                      }
                      alt={pet.name}
                      className="w-24 h-24 rounded-2xl object-cover shrink-0 border border-slate-200"
                    />
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold font-serif text-slate-900">
                          {pet.name}
                        </h2>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800">
                          {pet.species} • {pet.size_category}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 font-medium">
                        {pet.breed} • {pet.weight_kg} kg • {pet.gender}
                      </div>
                      {pet.microchip_id && (
                        <div className="text-[11px] text-slate-500 font-mono">
                          Microchip: {pet.microchip_id}
                        </div>
                      )}
                      {pet.blood_group && (
                        <div className="text-[11px] text-slate-500">
                          Blood Group: <strong>{pet.blood_group}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 text-xs text-slate-700 space-y-1.5 border border-slate-100">
                    <div>
                      <strong className="text-slate-900">Temperament:</strong>{" "}
                      {pet.temperament}
                    </div>
                    <div>
                      <strong className="text-slate-900">Handling Notes:</strong>{" "}
                      {pet.special_handling_notes || "None declared"}
                    </div>
                    {pet.allergies && (
                      <div className="text-rose-700">
                        <strong>Allergies:</strong> {pet.allergies}
                      </div>
                    )}
                    {pet.existing_conditions && (
                      <div className="text-amber-800">
                        <strong>Conditions:</strong> {pet.existing_conditions}
                      </div>
                    )}
                  </div>

                  {/* Caregiver Sharing Section */}
                  <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-sky-900 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        <span>Authorised Caregivers ({petCaregivers.length})</span>
                      </span>
                      <button
                        onClick={() =>
                          setSharePetId(sharePetId === pet.id ? null : pet.id)
                        }
                        className="text-[11px] font-bold text-teal-700 hover:underline"
                      >
                        + Share Access
                      </button>
                    </div>

                    {petCaregivers.map((cg) => (
                      <div
                        key={cg.id}
                        className="flex items-center justify-between text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-sky-100"
                      >
                        <div>
                          <span className="font-bold text-slate-900">
                            {cg.caregiver_name}
                          </span>{" "}
                          <span className="text-slate-500">
                            ({cg.relationship}) • {cg.access_level.replace(/_/g, " ")}
                          </span>
                        </div>
                        <button
                          onClick={() => handleRemoveCaregiver(cg.id)}
                          className="text-rose-600 hover:text-rose-800"
                          title="Revoke access"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    {sharePetId === pet.id && (
                      <form
                        onSubmit={handleAddCaregiver}
                        className="pt-2 space-y-2 border-t border-sky-200"
                      >
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <input
                            type="text"
                            required
                            placeholder="Caregiver Name"
                            value={cgName}
                            onChange={(e) => setCgName(e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                          />
                          <input
                            type="email"
                            required
                            placeholder="Email"
                            value={cgEmail}
                            onChange={(e) => setCgEmail(e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <select
                            value={cgRole}
                            onChange={(e) =>
                              setCgRole(
                                e.target.value as PetCaregiver["relationship"]
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                          >
                            <option value="FAMILY">Family Member</option>
                            <option value="PET_SITTER">Pet Sitter</option>
                            <option value="VETERINARIAN">Veterinarian</option>
                            <option value="GROOMER">Groomer</option>
                          </select>
                          <select
                            value={cgAccess}
                            onChange={(e) =>
                              setCgAccess(
                                e.target.value as PetCaregiver["access_level"]
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                          >
                            <option value="VIEW_SUMMARY">Summary Only</option>
                            <option value="VIEW_FULL_HEALTH">Full Health Records</option>
                            <option value="EMERGENCY_ONLY">Emergency Contact</option>
                          </select>
                        </div>
                        <button
                          type="submit"
                          className="w-full py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                        >
                          Grant Authorised Access
                        </button>
                      </form>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                    <span className="text-xs text-teal-700 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-4 h-4" />
                      {pet.vaccination_status.replace(/_/g, " ")}
                    </span>

                    <div className="flex items-center gap-2">
                      <Link
                        href="/account/timeline"
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-teal-50 text-teal-800 font-semibold hover:bg-teal-100 flex items-center gap-1"
                      >
                        <Activity className="w-3.5 h-3.5" />
                        Timeline
                      </Link>
                      <Link
                        href="/account/health"
                        className="text-xs px-2.5 py-1.5 rounded-lg bg-sky-50 text-sky-800 font-semibold hover:bg-sky-100 flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Records
                      </Link>
                      <Link
                        href={`/account/pets/${pet.id}`}
                        className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
