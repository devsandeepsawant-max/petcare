"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { Pet, Reminder, ReminderCategory, ReminderStatus } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import {
  ArrowLeft,
  Bell,
  Plus,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  X,
} from "lucide-react";

const REMINDER_CATEGORIES: { value: ReminderCategory; label: string }[] = [
  { value: "VACCINATION", label: "Vaccination" },
  { value: "MEDICATION", label: "Medication" },
  { value: "DEWORMING", label: "Deworming" },
  { value: "GROOMING", label: "Grooming" },
  { value: "VET_APPOINTMENT", label: "Veterinary Appointment" },
  { value: "HEALTH_CHECKUP", label: "Health Checkup" },
];

export default function RemindersPage() {
  const [pets, setPets] = useState<Pet[]>(() => globalStore.getAllPets());

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [petFilter, setPetFilter] = useState<string>("ALL");
  const [reminders, setReminders] = useState<Reminder[]>(() =>
    globalStore.getReminders()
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
    fetch("/api/reminders?petId=ALL&status=ALL")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.reminders) setReminders(data.reminders);
      })
      .catch(() => {});
  }, []);

  // Create form
  const [showForm, setShowForm] = useState(false);
  const [petId, setPetId] = useState(pets[0]?.id || "");
  const [category, setCategory] = useState<ReminderCategory>("MEDICATION");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [dueTime, setDueTime] = useState("09:00");
  const [repeatInterval, setRepeatInterval] =
    useState<Reminder["repeat_interval"]>("NONE");

  const refresh = async (pet = petFilter, status = statusFilter) => {
    const res = await fetch(
      `/api/reminders?petId=${encodeURIComponent(pet)}&status=${encodeURIComponent(status)}`
    );
    if (res.ok) {
      const data = await res.json();
      setReminders(data.reminders || []);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !petId) return;

    const res = await fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pet_id: petId,
        category,
        title,
        description: description || undefined,
        due_date: dueDate,
        due_time: dueTime || undefined,
        repeat_interval: repeatInterval,
      }),
    });

    if (res.ok) {
      setShowForm(false);
      setTitle("");
      setDescription("");
      await refresh();
    } else {
      const data = await res.json();
      alert(data.error || "Failed to create reminder.");
    }
  };

  const handleComplete = async (id: string) => {
    await fetch(`/api/reminders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "COMPLETED" }),
    });
    await refresh();
  };

  const handleSnooze = async (id: string, days: number) => {
    await fetch(`/api/reminders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "SNOOZED", snoozeDays: days }),
    });
    await refresh();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/reminders/${id}`, { method: "DELETE" });
    await refresh();
  };

  const counts = {
    OVERDUE: globalStore.getReminders({ status: "OVERDUE" }).length,
    DUE_TODAY: globalStore.getReminders({ status: "DUE_TODAY" }).length,
    UPCOMING: globalStore.getReminders({ status: "UPCOMING" }).length,
    COMPLETED: globalStore.getReminders({ status: "COMPLETED" }).length,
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
                <span>Back to Dashboard</span>
              </Link>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
                Smart Care Reminders
              </h1>
              <p className="text-xs text-slate-500">
                In-app reminder engine for vaccines, medications, deworming, and grooming.
                (External SMS/Email delivery requires configured provider keys.)
              </p>
            </div>

            <button
              onClick={() => setShowForm(!showForm)}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-soft self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Create Reminder</span>
            </button>
          </div>

          {/* Status Summary Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { key: "ALL", label: "All Reminders", count: reminders.length, color: "bg-white border-slate-200 text-slate-900" },
              { key: "OVERDUE", label: "Overdue", count: counts.OVERDUE, color: "bg-rose-50 border-rose-200 text-rose-800" },
              { key: "DUE_TODAY", label: "Due Today", count: counts.DUE_TODAY, color: "bg-amber-50 border-amber-200 text-amber-800" },
              { key: "UPCOMING", label: "Upcoming", count: counts.UPCOMING, color: "bg-sky-50 border-sky-200 text-sky-800" },
              { key: "COMPLETED", label: "Completed", count: counts.COMPLETED, color: "bg-teal-50 border-teal-200 text-teal-800" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setStatusFilter(tab.key);
                  refresh(petFilter, tab.key);
                }}
                className={`p-3.5 rounded-2xl border text-left transition-all ${tab.color} ${
                  statusFilter === tab.key ? "ring-2 ring-teal-600" : ""
                }`}
              >
                <div className="text-[11px] font-bold uppercase">{tab.label}</div>
                <div className="text-2xl font-serif font-bold mt-0.5">
                  {tab.count}
                </div>
              </button>
            ))}
          </div>

          {/* Pet Filter */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm max-w-xs">
            <select
              value={petFilter}
              onChange={(e) => {
                setPetFilter(e.target.value);
                refresh(e.target.value, statusFilter);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
            >
              <option value="ALL">All Pets</option>
              {pets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Create Reminder Form */}
          {showForm && (
            <div className="bg-white p-6 rounded-3xl border-2 border-teal-500 shadow-hover space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-serif font-bold text-slate-900">
                  Schedule New Care Reminder
                </h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                        setCategory(e.target.value as ReminderCategory)
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                    >
                      {REMINDER_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">
                      Repeat Interval
                    </label>
                    <select
                      value={repeatInterval}
                      onChange={(e) =>
                        setRepeatInterval(
                          e.target.value as Reminder["repeat_interval"]
                        )
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                    >
                      <option value="NONE">One-time</option>
                      <option value="DAILY">Daily</option>
                      <option value="WEEKLY">Weekly</option>
                      <option value="MONTHLY">Monthly</option>
                      <option value="YEARLY">Yearly</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1 space-y-1">
                    <label className="font-semibold text-slate-700">
                      Due Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                  <div className="sm:col-span-1 space-y-1">
                    <label className="font-semibold text-slate-700">
                      Time (Optional)
                    </label>
                    <input
                      type="time"
                      value={dueTime}
                      onChange={(e) => setDueTime(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                  <div className="sm:col-span-1 space-y-1">
                    <label className="font-semibold text-slate-700">
                      Reminder Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Monthly Heartworm Chew"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">
                    Notes / Instructions
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Give with evening meal..."
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-teal-600 text-white font-semibold"
                  >
                    Save Reminder
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Reminders List */}
          {reminders.length === 0 ? (
            <div className="bg-white p-10 rounded-3xl border border-slate-200 text-center space-y-2">
              <Bell className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-900">No Reminders Match</h3>
              <p className="text-xs text-slate-500">
                Create a reminder for vaccinations, medications, or grooming.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reminders.map((rem) => {
                const pet = pets.find((p) => p.id === rem.pet_id);
                return (
                  <div
                    key={rem.id}
                    className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            rem.status === "OVERDUE"
                              ? "bg-rose-100 text-rose-800"
                              : rem.status === "DUE_TODAY"
                              ? "bg-amber-100 text-amber-800"
                              : rem.status === "COMPLETED"
                              ? "bg-teal-100 text-teal-800"
                              : "bg-sky-100 text-sky-800"
                          }`}
                        >
                          {rem.status.replace("_", " ")}
                        </span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {rem.category.replace("_", " ")}
                        </span>
                        <span className="text-xs font-bold text-teal-700">
                          {pet?.name}
                        </span>
                      </div>

                      <h3
                        className={`font-bold text-base ${
                          rem.status === "COMPLETED"
                            ? "line-through text-slate-400"
                            : "text-slate-900"
                        }`}
                      >
                        {rem.title}
                      </h3>
                      {rem.description && (
                        <p className="text-xs text-slate-600">
                          {rem.description}
                        </p>
                      )}
                      <div className="text-xs text-slate-500 flex items-center gap-3 pt-0.5">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Due: {formatDate(rem.due_date)}
                          {rem.due_time ? ` at ${rem.due_time}` : ""}
                        </span>
                        {rem.repeat_interval !== "NONE" && (
                          <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-semibold">
                            Repeats: {rem.repeat_interval}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {rem.status !== "COMPLETED" && (
                        <>
                          <button
                            onClick={() => handleComplete(rem.id)}
                            className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Done</span>
                          </button>
                          <button
                            onClick={() => handleSnooze(rem.id, 3)}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold"
                          >
                            Snooze +3d
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleDelete(rem.id)}
                        className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50"
                        title="Delete reminder"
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

