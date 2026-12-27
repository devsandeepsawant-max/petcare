"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AccountSubNav from "@/components/layout/AccountSubNav";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge, BadgeVariant } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import globalStore from "@/lib/data/store";
import { HealthRecord, Pet, Reminder, TimelineEvent } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/utils";
import {
  Activity,
  Bell,
  Calendar,
  FileText,
  Scissors,
  Clock,
  Plus,
  Search,
} from "lucide-react";

export default function PetHealthTimelinePage() {
  const [pets, setPets] = useState<Pet[]>(() => globalStore.getAllPets());
  const [records, setRecords] = useState<HealthRecord[]>(() =>
    globalStore.getHealthRecords()
  );
  const [reminders, setReminders] = useState<Reminder[]>(() =>
    globalStore.getReminders()
  );
  const [appointments, setAppointments] = useState(() =>
    globalStore.getAppointments()
  );
  const [selectedPet, setSelectedPet] = useState<string>("ALL");
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    Promise.all([
      fetch("/api/pets").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/health-records?petId=ALL&category=ALL").then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/reminders?petId=ALL&status=ALL").then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/bookings").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([pData, hData, rData, bData]) => {
        if (pData?.pets) setPets(pData.pets);
        if (hData?.records) setRecords(hData.records);
        if (rData?.reminders) setReminders(rData.reminders);
        if (bData?.appointments) setAppointments(bData.appointments);
      })
      .catch(() => {});
  }, []);

  const petMap = new Map(pets.map((p) => [p.id, p]));
  const allEvents: TimelineEvent[] = [
    ...records
      .filter((r) => selectedPet === "ALL" || r.pet_id === selectedPet)
      .map((r) => ({
        id: `tl-hr-${r.id}`,
        pet_id: r.pet_id,
        pet_name: petMap.get(r.pet_id)?.name || "Pet",
        date: r.record_date,
        title: r.title,
        description:
          r.notes ||
          (r.vet_or_clinic_name ? `Clinic: ${r.vet_or_clinic_name}` : "Health record"),
        source: "HEALTH_RECORD" as const,
        category: r.category,
        status: "COMPLETED" as const,
        attachment_name: r.attachment_name,
        attachment_url: r.attachment_url,
      })),
    ...reminders
      .filter((rem) => selectedPet === "ALL" || rem.pet_id === selectedPet)
      .map((rem) => ({
        id: `tl-rem-${rem.id}`,
        pet_id: rem.pet_id,
        pet_name: petMap.get(rem.pet_id)?.name || "Pet",
        date: rem.due_date,
        time: rem.due_time,
        title: rem.title,
        description: rem.description || "Care reminder",
        source: "REMINDER" as const,
        category: rem.category,
        status: (rem.status === "SNOOZED" ? "UPCOMING" : rem.status) as TimelineEvent["status"],
      })),
    ...appointments
      .filter((apt: any) => selectedPet === "ALL" || apt.pet_id === selectedPet)
      .map((apt: any) => ({
        id: `tl-apt-${apt.id}`,
        pet_id: apt.pet_id,
        pet_name: apt.pet?.name || petMap.get(apt.pet_id)?.name || "Pet",
        date: apt.scheduled_date,
        time: apt.start_time,
        title: apt.service?.name || "Grooming Appointment",
        description: `Ref: ${apt.reference_code}`,
        source: "APPOINTMENT" as const,
        category: "APPOINTMENT",
        status: apt.status,
      })),
  ].sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
  const filteredEvents = allEvents.filter((ev) => {
    if (sourceFilter !== "ALL" && ev.source !== sourceFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        ev.title.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        ev.pet_name.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const overdueCount = allEvents.filter((e) => e.status === "OVERDUE").length;
  const upcomingCount = allEvents.filter(
    (e) =>
      e.status === "UPCOMING" ||
      e.status === "DUE_TODAY" ||
      e.status === "CONFIRMED" ||
      e.status === "PENDING"
  ).length;

  const getSourceIcon = (source: string) => {
    switch (source) {
      case "HEALTH_RECORD":
        return FileText;
      case "REMINDER":
        return Bell;
      case "GROOMING_SESSION":
        return Scissors;
      default:
        return Calendar;
    }
  };

  const getStatusVariant = (status: string): BadgeVariant => {
    switch (status) {
      case "OVERDUE":
        return "rose";
      case "DUE_TODAY":
        return "amber";
      case "UPCOMING":
      case "CONFIRMED":
        return "sky";
      case "COMPLETED":
        return "teal";
      default:
        return "slate";
    }
  };

  return (
    <>
      <Navbar />

      <main id="main-content" className="flex-1 py-10 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <PageHeader
            backHref="/account"
            title="Unified Pet Health Timeline"
            subtitle="Chronological view of vaccinations, medications, vet visits, grooming sessions, and smart reminders."
            icon={Activity}
            actions={
              <>
                <Link
                  href="/account/health"
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5 text-teal-600" />
                  <span>Health Record</span>
                </Link>
                <Link
                  href="/account/reminders"
                  className="px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Reminder</span>
                </Link>
              </>
            }
          />

          <AccountSubNav petsCount={pets.length} />

          {/* Summary Strip */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-slate-500">
                Total Events
              </div>
              <div className="text-2xl font-serif font-bold text-slate-900 mt-0.5">
                {allEvents.length}
              </div>
            </div>
            <div className="bg-sky-50 p-4 rounded-2xl border border-sky-200 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-sky-800">
                Upcoming / Active
              </div>
              <div className="text-2xl font-serif font-bold text-sky-900 mt-0.5">
                {upcomingCount}
              </div>
            </div>
            <div className="bg-rose-50 p-4 rounded-2xl border border-rose-200 shadow-sm">
              <div className="text-[11px] font-bold uppercase text-rose-800">
                Overdue Attention
              </div>
              <div className="text-2xl font-serif font-bold text-rose-900 mt-0.5">
                {overdueCount}
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="tl-search"
                className="text-[11px] font-semibold text-slate-500 uppercase block mb-1"
              >
                Search Timeline
              </label>
              <div className="relative">
                <input
                  id="tl-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Vaccine, clinic, grooming..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              </div>
            </div>

            <div>
              <label
                htmlFor="tl-pet"
                className="text-[11px] font-semibold text-slate-500 uppercase block mb-1"
              >
                Filter by Pet
              </label>
              <select
                id="tl-pet"
                value={selectedPet}
                onChange={(e) => setSelectedPet(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-medium"
              >
                <option value="ALL">All Pets ({pets.length})</option>
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.breed})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tl-source"
                className="text-[11px] font-semibold text-slate-500 uppercase block mb-1"
              >
                Event Source
              </label>
              <select
                id="tl-source"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-medium"
              >
                <option value="ALL">All Care Events</option>
                <option value="HEALTH_RECORD">Health Records &amp; Vaccines</option>
                <option value="REMINDER">Smart Reminders</option>
                <option value="APPOINTMENT">Appointments</option>
                <option value="GROOMING_SESSION">Grooming Sessions</option>
              </select>
            </div>
          </div>

          {/* Chronological Timeline */}
          {filteredEvents.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No Timeline Events Found"
              description="Try clearing your search or filters, or add a new health record or reminder."
              action={
                <button
                  onClick={() => {
                    setSelectedPet("ALL");
                    setSourceFilter("ALL");
                    setSearchQuery("");
                  }}
                  className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <ol
              aria-label="Pet Health Timeline"
              className="relative pl-6 sm:pl-8 space-y-6 before:content-[''] before:absolute before:left-2.5 sm:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200"
            >
              {filteredEvents.map((event) => {
                const Icon = getSourceIcon(event.source);
                const isOverdue = event.status === "OVERDUE";
                const isDueToday = event.status === "DUE_TODAY";

                return (
                  <li key={event.id} className="relative">
                    <div
                      className={`absolute -left-6 sm:-left-8 top-4 w-6 h-6 rounded-full border-2 border-white shadow-sm flex items-center justify-center ${
                        isOverdue
                          ? "bg-rose-600 text-white"
                          : isDueToday
                          ? "bg-amber-500 text-white"
                          : event.source === "HEALTH_RECORD"
                          ? "bg-teal-600 text-white"
                          : event.source === "GROOMING_SESSION"
                          ? "bg-sky-600 text-white"
                          : "bg-slate-700 text-white"
                      }`}
                    >
                      <Icon className="w-3 h-3" aria-hidden="true" />
                    </div>

                    <div
                      className={`bg-white p-5 rounded-2xl border shadow-sm space-y-2.5 transition-all hover:shadow-soft ${
                        isOverdue
                          ? "border-rose-300 bg-rose-50/20"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="teal">{event.pet_name}</Badge>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            {event.category.replace(/_/g, " ")}
                          </span>
                          <Badge variant={getStatusVariant(event.status)}>
                            {event.status.replace("_", " ")}
                          </Badge>
                        </div>

                        <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {formatDate(event.date)}
                            {event.time ? ` • ${formatTime(event.time)}` : ""}
                          </span>
                        </div>
                      </div>

                      <h3 className="text-base font-bold text-slate-900">
                        {event.title}
                      </h3>

                      <p className="text-xs text-slate-600 leading-relaxed">
                        {event.description}
                      </p>

                      {event.meta && Object.keys(event.meta).length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {Object.entries(event.meta).map(([k, v]) => (
                            <span
                              key={k}
                              className="text-[11px] bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-lg"
                            >
                              <strong>{k}:</strong> {v}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
