"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { HealthRecord, HealthRecordCategory, Pet } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  FileText,
  Plus,
  Trash2,
  Edit2,
  Upload,
  CheckCircle2,
  Paperclip,
  X,
} from "lucide-react";

const CATEGORIES: { value: HealthRecordCategory; label: string }[] = [
  { value: "VACCINATION", label: "Vaccination" },
  { value: "MEDICATION", label: "Medication" },
  { value: "DEWORMING", label: "Deworming" },
  { value: "VET_CONSULTATION", label: "Vet Consultation" },
  { value: "MEDICAL_REPORT", label: "Medical Report" },
  { value: "PRESCRIPTION", label: "Prescription" },
  { value: "ALLERGY", label: "Allergy" },
  { value: "HEALTH_CHECKUP", label: "Health Checkup" },
];

export default function HealthRecordsPage() {
  const [pets, setPets] = useState<Pet[]>(() => globalStore.getAllPets());

  const [selectedPet, setSelectedPet] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [records, setRecords] = useState<HealthRecord[]>(() =>
    globalStore.getHealthRecords()
  );

  useEffect(() => {
    fetch("/api/pets")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.pets?.length) {
          setPets(data.pets);
          setPetId((prev) => prev || data.pets[0].id);
        }
      })
      .catch(() => {});
    fetch("/api/health-records?petId=ALL&category=ALL")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.records) setRecords(data.records);
      })
      .catch(() => {});
  }, []);

  // Modal / Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [petId, setPetId] = useState(pets[0]?.id || "");
  const [category, setCategory] = useState<HealthRecordCategory>("VACCINATION");
  const [title, setTitle] = useState("");
  const [recordDate, setRecordDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [nextDueDate, setNextDueDate] = useState("");
  const [clinicName, setClinicName] = useState("");
  const [dosage, setDosage] = useState("");
  const [notes, setNotes] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [fileError, setFileError] = useState("");

  const refresh = async (pet = selectedPet, cat = selectedCategory) => {
    const res = await fetch(
      `/api/health-records?petId=${encodeURIComponent(pet)}&category=${encodeURIComponent(cat)}`
    );
    if (res.ok) {
      const data = await res.json();
      setRecords(data.records || []);
    }
  };

  const handleFilterPet = (val: string) => {
    setSelectedPet(val);
    refresh(val, selectedCategory);
  };

  const handleFilterCategory = (val: string) => {
    setSelectedCategory(val);
    refresh(selectedPet, val);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError("");
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("bucket", "pet-documents");

    try {
      const res = await fetch("/api/storage/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setFileError(data.error || "Document upload failed.");
        return;
      }
      setAttachmentName(data.name || file.name);
      setAttachmentUrl(data.url || "");
    } catch {
      setFileError("Network error uploading document.");
    }
  };

  const openNewForm = () => {
    setEditingId(null);
    setPetId(pets[0]?.id || "");
    setCategory("VACCINATION");
    setTitle("");
    setRecordDate(new Date().toISOString().split("T")[0]);
    setNextDueDate("");
    setClinicName("");
    setDosage("");
    setNotes("");
    setAttachmentName("");
    setAttachmentUrl("");
    setShowForm(true);
  };

  const openEditForm = (rec: HealthRecord) => {
    setEditingId(rec.id);
    setPetId(rec.pet_id);
    setCategory(rec.category);
    setTitle(rec.title);
    setRecordDate(rec.record_date);
    setNextDueDate(rec.next_due_date || "");
    setClinicName(rec.vet_or_clinic_name || "");
    setDosage(rec.dosage || "");
    setNotes(rec.notes || "");
    setAttachmentName(rec.attachment_name || "");
    setAttachmentUrl(rec.attachment_url || "");
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !petId) return;

    const payload = {
      pet_id: petId,
      category,
      title,
      record_date: recordDate,
      next_due_date: nextDueDate || undefined,
      vet_or_clinic_name: clinicName || undefined,
      dosage: dosage || undefined,
      notes: notes || undefined,
      attachment_name: attachmentName || undefined,
      attachment_url: attachmentUrl || undefined,
    };

    const res = editingId
      ? await fetch(`/api/health-records/${editingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      : await fetch("/api/health-records", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

    if (res.ok) {
      setShowForm(false);
      await refresh();
    } else {
      const data = await res.json();
      setFileError(data.error || "Failed to save record.");
    }
  };

  const handleDelete = async (id: string) => {
    if (
      !confirm(
        "Are you sure you want to permanently delete this health record? This action cannot be undone."
      )
    ) {
      return;
    }
    const res = await fetch(`/api/health-records/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refresh();
    } else {
      const data = await res.json();
      alert(data.error || "Failed to delete record.");
    }
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <Link
                href="/account"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Pet Parent Dashboard</span>
              </Link>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
                Centralised Health Records Vault
              </h1>
              <p className="text-xs text-slate-500">
                Vaccinations, prescriptions, lab reports, deworming, and vet consultation logs.
              </p>
            </div>

            <button
              onClick={openNewForm}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-soft self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Health Record</span>
            </button>
          </div>

          {/* Filters */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                Filter by Pet
              </label>
              <select
                value={selectedPet}
                onChange={(e) => handleFilterPet(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="ALL">All Pets</option>
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.breed})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                Filter by Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => handleFilterCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="ALL">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Add / Edit Form Modal */}
          {showForm && (
            <div className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-teal-500 shadow-hover space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-serif font-bold text-slate-900">
                  {editingId ? "Edit Health Record" : "Add New Health Record"}
                </h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Pet *</label>
                    <select
                      value={petId}
                      onChange={(e) => setPetId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                    >
                      {pets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as HealthRecordCategory)
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Record Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={recordDate}
                      onChange={(e) => setRecordDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Title / Vaccine / Medicine Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Anti-Rabies Booster, Ear Checkup"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Vet / Clinic Name
                    </label>
                    <input
                      type="text"
                      value={clinicName}
                      onChange={(e) => setClinicName(e.target.value)}
                      placeholder="e.g. Indiranagar Pet Wellness Clinic"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Dosage / Batch (Optional)
                    </label>
                    <input
                      type="text"
                      value={dosage}
                      onChange={(e) => setDosage(e.target.value)}
                      placeholder="e.g. 1 tablet daily, Batch #NB-2026"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Next Due Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={nextDueDate}
                      onChange={(e) => setNextDueDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <label className="font-semibold text-slate-700">
                    Clinical Notes & Observations
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Record symptoms, vet advice, or reaction observations..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  ></textarea>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-300 font-semibold text-slate-700 cursor-pointer hover:bg-slate-100">
                    <Upload className="w-3.5 h-3.5 text-teal-600" />
                    <span>Attach Certificate / Report (PDF/Image)</span>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  {attachmentName && (
                    <span className="text-teal-700 font-semibold flex items-center gap-1">
                      <Paperclip className="w-3.5 h-3.5" />
                      {attachmentName}
                    </span>
                  )}
                  {fileError && (
                    <span className="text-rose-600">{fileError}</span>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                  >
                    {editingId ? "Update Record" : "Save Health Record"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Records List */}
          {records.length === 0 ? (
            <div className="bg-white p-10 rounded-3xl border border-slate-200 text-center space-y-2">
              <FileText className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-900">
                No Health Records Found
              </h3>
              <p className="text-xs text-slate-500">
                Add a vaccination, prescription, or vet checkup to start building your pet&apos;s health vault.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((rec) => {
                const pet = pets.find((p) => p.id === rec.pet_id);
                return (
                  <div
                    key={rec.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800">
                          {rec.category.replace("_", " ")}
                        </span>
                        <span className="text-xs font-bold text-sky-700">
                          {pet?.name || "Pet"}
                        </span>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs text-slate-500">
                          {formatDate(rec.record_date)}
                        </span>
                        {rec.is_verified && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" /> Vet Verified
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-base text-slate-900">
                        {rec.title}
                      </h3>

                      {rec.vet_or_clinic_name && (
                        <div className="text-xs text-slate-600">
                          Clinic / Provider: <strong>{rec.vet_or_clinic_name}</strong>
                        </div>
                      )}

                      {rec.dosage && (
                        <div className="text-xs text-slate-600">
                          Dosage: {rec.dosage}
                        </div>
                      )}

                      {rec.notes && (
                        <p className="text-xs text-slate-500 max-w-2xl">
                          {rec.notes}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {rec.next_due_date && (
                          <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                            Next Due: {formatDate(rec.next_due_date)}
                          </span>
                        )}
                        {rec.attachment_name && (
                          <span className="text-[11px] font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded flex items-center gap-1">
                            <Paperclip className="w-3 h-3" />
                            {rec.attachment_name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => openEditForm(rec)}
                        className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50"
                        title="Edit record"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(rec.id)}
                        className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                        title="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

