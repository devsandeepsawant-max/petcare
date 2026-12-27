"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { HealthRecord, HealthRecordCategory, Pet } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import {
  Stethoscope,
  FileText,
  Plus,
  ShieldCheck,
  Lock,
  CheckCircle2,
  ClipboardList,
} from "lucide-react";

export default function VeterinarianDashboardPage() {
  const router = useRouter();
  const [authUser, setAuthUser] = useState<{
    full_name: string;
    role: string;
  } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [patients, setPatients] = useState<Pet[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string>("");
  const [records, setRecords] = useState<HealthRecord[]>([]);

  const [category, setCategory] =
    useState<HealthRecordCategory>("VET_CONSULTATION");
  const [title, setTitle] = useState("");
  const [dosage, setDosage] = useState("");
  const [notes, setNotes] = useState("");
  const [nextDueDate, setNextDueDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const loadRecords = async (petId: string) => {
    if (!petId) return;
    const res = await fetch(
      `/api/health-records?petId=${encodeURIComponent(petId)}&category=ALL`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data = await res.json();
      setRecords(data.records || []);
    }
  };

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data) => {
        const user = data?.user;
        setAuthUser(user || null);
        setAuthChecked(true);
        const role = (user?.role || "pet_parent").toLowerCase();
        if (!["veterinarian", "admin"].includes(role)) {
          router.replace(role === "provider" ? "/provider" : "/account");
          return;
        }
        const petsRes = await fetch("/api/pets", { cache: "no-store" });
        if (petsRes.ok) {
          const pData = await petsRes.json();
          const list = (pData.pets as Pet[]) || [];
          setPatients(list);
          if (list[0]?.id) {
            setSelectedPetId(list[0].id);
            await loadRecords(list[0].id);
          }
        }
      })
      .catch(() => setAuthChecked(true));
  }, [router]);

  const handleSelectPet = async (petId: string) => {
    setSelectedPetId(petId);
    await loadRecords(petId);
  };

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPetId || !title.trim()) return;
    setSaving(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/health-records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pet_id: selectedPetId,
          category,
          title: title.trim(),
          record_date: new Date().toISOString().split("T")[0],
          next_due_date: nextDueDate || undefined,
          vet_or_clinic_name: authUser?.full_name || "Veterinarian",
          dosage: dosage || undefined,
          notes: notes || undefined,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setStatusMsg(err.error || "Failed to save clinical record.");
        return;
      }
      setTitle("");
      setDosage("");
      setNotes("");
      setNextDueDate("");
      setStatusMsg("Clinical record saved to pet's authorised medical timeline.");
      await loadRecords(selectedPetId);
    } finally {
      setSaving(false);
    }
  };

  if (!authChecked) {
    return (
      <>
        <Navbar />
        <main className="flex-1 py-16 text-center text-sm text-slate-500">
          Verifying Veterinarian credentials...
        </main>
        <Footer />
      </>
    );
  }

  const role = (authUser?.role || "pet_parent").toLowerCase();
  if (!["veterinarian", "admin"].includes(role)) {
    return (
      <>
        <Navbar />
        <main className="flex-1 py-16 px-4 text-center max-w-lg mx-auto space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-serif font-bold text-slate-900">
            Veterinarian Access Required
          </h1>
          <p className="text-xs text-slate-600">
            Only authorised Veterinarians or Admins can access clinical patient records.
          </p>
          <Link
            href="/account"
            className="inline-block px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-semibold"
          >
            Return to Dashboard
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const activePet = patients.find((p) => p.id === selectedPetId);

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 py-10 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="bg-sky-950 text-white p-6 sm:p-8 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-soft">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                <Stethoscope className="w-4 h-4" />
                <span>Veterinarian Clinical Portal</span>
              </span>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold">
                {authUser?.full_name || "Veterinarian"}
              </h1>
              <p className="text-xs text-sky-200">
                Authorised patient profiles, medical timelines, vaccinations &amp; consultation logs.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-teal-300" />
              <span>{patients.length} Authorised Patients</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Authorised Patients */}
            <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-5 shadow-soft space-y-4">
              <h2 className="text-base font-serif font-bold text-slate-900">
                Authorised Patients
              </h2>
              {patients.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No authorised patients shared with your clinic yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {patients.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPet(p.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-colors flex items-center gap-3 ${
                        selectedPetId === p.id
                          ? "bg-sky-50 border-sky-400"
                          : "bg-white border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <img
                        src={
                          p.photo_url ||
                          "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=200"
                        }
                        alt={p.name}
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-sm text-slate-900 truncate">
                          {p.name} ({p.species})
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {p.breed} • {p.weight_kg} kg
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Patient Medical History + Add Consultation/Vaccination */}
            <div className="lg:col-span-8 space-y-6">
              {activePet && (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-soft space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-serif font-bold text-slate-900">
                        {activePet.name} — Clinical Summary
                      </h2>
                      <p className="text-xs text-slate-500">
                        Allergies: {activePet.allergies || "None recorded"} • Conditions:{" "}
                        {activePet.existing_conditions || "None recorded"}
                      </p>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-teal-100 text-teal-800">
                      {activePet.vaccination_status.replace(/_/g, " ")}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <ClipboardList className="w-3.5 h-3.5" />
                      <span>Medical History ({records.length})</span>
                    </h3>
                    {records.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No medical records logged yet for {activePet.name}.
                      </p>
                    ) : (
                      records.map((rec) => (
                        <div
                          key={rec.id}
                          className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-0.5 text-xs">
                            <div className="font-bold text-slate-900">
                              {rec.title}{" "}
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-sky-100 text-sky-800 ml-1">
                                {rec.category.replace(/_/g, " ")}
                              </span>
                            </div>
                            {rec.notes && (
                              <p className="text-slate-600">{rec.notes}</p>
                            )}
                            {rec.dosage && (
                              <p className="text-teal-800 font-medium">
                                Dosage / Rx: {rec.dosage}
                              </p>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 shrink-0">
                            {formatDate(rec.record_date)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Add Consultation / Prescription / Vaccination */}
              <form
                onSubmit={handleAddRecord}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-soft space-y-4"
              >
                <h2 className="text-base font-serif font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-teal-600" />
                  <span>Add Consultation / Vaccination / Prescription</span>
                </h2>

                {statusMsg && (
                  <div className="p-3 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{statusMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Record Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as HealthRecordCategory)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                    >
                      <option value="VET_CONSULTATION">Vet Consultation</option>
                      <option value="VACCINATION">Vaccination</option>
                      <option value="PRESCRIPTION">Prescription</option>
                      <option value="HEALTH_CHECKUP">Health Checkup</option>
                      <option value="DEWORMING">Deworming</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Annual Booster / Skin Checkup"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Prescription / Dosage (optional)
                    </label>
                    <input
                      type="text"
                      value={dosage}
                      onChange={(e) => setDosage(e.target.value)}
                      placeholder="e.g. 1 tablet daily for 5 days"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Next Follow-up / Due Date (optional)
                    </label>
                    <input
                      type="date"
                      value={nextDueDate}
                      onChange={(e) => setNextDueDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Clinical Notes &amp; Recommendations
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Enter clinical observations and follow-up advice..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving || !selectedPetId}
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <FileText className="w-4 h-4" />
                  <span>{saving ? "Saving..." : "Save Clinical Record"}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

