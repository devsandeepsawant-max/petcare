"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { Appointment, HealthRecord, Pet, Reminder } from "@/lib/types";
import { formatCurrency, formatDate, formatTime } from "@/lib/utils";
import {
  Activity,
  AlertCircle,
  Bell,
  Calendar,
  FileText,
  Plus,
  Search,
  Sparkles,
  CheckCircle2,
  Clock,
} from "lucide-react";

export default function AccountDashboard() {
  const session = globalStore.getSession();
  const customer =
    globalStore.getCustomerByUserId(session.userId) ||
    globalStore.getCustomers()[0];

  const [pets, setPets] = useState<Pet[]>(() =>
    globalStore.getPetsByCustomerId(customer.id)
  );
  const [appointments, setAppointments] = useState<Appointment[]>(() =>
    globalStore.getAppointments({ customerId: customer.id })
  );
  const [reminders, setReminders] = useState<Reminder[]>(() =>
    globalStore.getReminders()
  );
  const [healthRecords, setHealthRecords] = useState<HealthRecord[]>(() =>
    globalStore.getHealthRecords()
  );

  useEffect(() => {
    Promise.all([
      fetch("/api/pets", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/bookings", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/reminders?petId=ALL&status=ALL", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/health-records?petId=ALL&category=ALL", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
    ])
      .then(([pData, bData, rData, hData]) => {
        if (pData?.pets) setPets(pData.pets);
        if (bData?.appointments) setAppointments(bData.appointments);
        if (rData?.reminders) setReminders(rData.reminders);
        if (hData?.records) setHealthRecords(hData.records);
      })
      .catch(() => {});
  }, []);

  const overdueReminders = reminders.filter((r) => r.status === "OVERDUE");
  const upcomingReminders = reminders.filter(
    (r) => r.status === "UPCOMING" || r.status === "DUE_TODAY"
  );
  const upcomingApt =
    appointments.find(
      (a) => a.status === "CONFIRMED" || a.status === "PENDING"
    ) || appointments[0];

  return (
    <>
      <Navbar />

      <main className="flex-1 py-8 lg:py-12 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-teal-800 to-teal-700 text-white p-6 sm:p-8 rounded-3xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-soft">
            <div className="space-y-1">
              <span className="text-xs uppercase tracking-wider font-semibold text-teal-200">
                PetCare Companion • Pet Parent Hub
              </span>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white">
                Welcome back, {customer.full_name}
              </h1>
              <p className="text-xs sm:text-sm text-teal-100">
                {pets.length} registered pets • {overdueReminders.length} overdue
                reminders • {upcomingReminders.length} upcoming care tasks
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/account/pets/new"
                className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/20 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Pet</span>
              </Link>
              <Link
                href="/account/health"
                className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/20 transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Add Health Record</span>
              </Link>
              <Link
                href="/account/reminders"
                className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/20 transition-colors"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Create Reminder</span>
              </Link>
              <Link
                href="/marketplace"
                className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 border border-white/20 transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Find Services</span>
              </Link>
              <Link
                href="/account/timeline"
                className="px-4 py-2 rounded-xl bg-white text-teal-800 hover:bg-teal-50 text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>View Timeline</span>
              </Link>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="flex overflow-x-auto border-b border-slate-200 gap-6 text-sm font-medium whitespace-nowrap">
            <Link
              href="/account"
              className="pb-3 border-b-2 border-teal-600 text-teal-700 font-bold"
            >
              Dashboard
            </Link>
            <Link
              href="/account/timeline"
              className="pb-3 text-slate-600 hover:text-teal-700 transition-colors flex items-center gap-1.5"
            >
              <Activity className="w-4 h-4" />
              <span>Health Timeline</span>
            </Link>
            <Link
              href="/account/pets"
              className="pb-3 text-slate-600 hover:text-teal-700 transition-colors"
            >
              My Pets ({pets.length})
            </Link>
            <Link
              href="/account/health"
              className="pb-3 text-slate-600 hover:text-teal-700 transition-colors"
            >
              Health Records ({healthRecords.length})
            </Link>
            <Link
              href="/account/reminders"
              className="pb-3 text-slate-600 hover:text-teal-700 transition-colors"
            >
              Reminders ({reminders.filter((r) => r.status !== "COMPLETED").length})
            </Link>
            <Link
              href="/account/bookings"
              className="pb-3 text-slate-600 hover:text-teal-700 transition-colors"
            >
              Bookings ({appointments.length})
            </Link>
            <Link
              href="/account/profile"
              className="pb-3 text-slate-600 hover:text-teal-700 transition-colors"
            >
              Profile
            </Link>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
              <div className="text-xs font-semibold text-slate-500 uppercase">
                Total Pets
              </div>
              <div className="text-3xl font-serif font-bold text-slate-900">
                {pets.length}
              </div>
              <Link
                href="/account/pets"
                className="text-xs text-teal-700 font-semibold hover:underline inline-block pt-1"
              >
                Manage profiles →
              </Link>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
              <div className="text-xs font-semibold text-slate-500 uppercase">
                Upcoming Reminders
              </div>
              <div className="text-3xl font-serif font-bold text-sky-700">
                {upcomingReminders.length}
              </div>
              <Link
                href="/account/reminders"
                className="text-xs text-sky-700 font-semibold hover:underline inline-block pt-1"
              >
                View schedule →
              </Link>
            </div>

            <div
              className={`p-5 rounded-2xl border shadow-sm space-y-1 ${
                overdueReminders.length > 0
                  ? "bg-rose-50 border-rose-200"
                  : "bg-white border-slate-200"
              }`}
            >
              <div className="text-xs font-semibold text-rose-700 uppercase flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Overdue Reminders</span>
              </div>
              <div className="text-3xl font-serif font-bold text-rose-700">
                {overdueReminders.length}
              </div>
              <Link
                href="/account/reminders"
                className="text-xs text-rose-700 font-semibold hover:underline inline-block pt-1"
              >
                Resolve now →
              </Link>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-1">
              <div className="text-xs font-semibold text-slate-500 uppercase">
                Health Records
              </div>
              <div className="text-3xl font-serif font-bold text-teal-700">
                {healthRecords.length}
              </div>
              <Link
                href="/account/health"
                className="text-xs text-teal-700 font-semibold hover:underline inline-block pt-1"
              >
                Open health vault →
              </Link>
            </div>
          </div>

          {/* Main 2-column grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left column: Recent Health Activities & Reminders */}
            <div className="lg:col-span-7 space-y-6">
              {/* Overdue / Due Today Alert Box */}
              {(overdueReminders.length > 0 || upcomingReminders.length > 0) && (
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-soft space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-serif font-bold text-slate-900 flex items-center gap-2">
                      <Bell className="w-5 h-5 text-teal-600" />
                      <span>Active Care Reminders</span>
                    </h2>
                    <Link
                      href="/account/reminders"
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      Manage all →
                    </Link>
                  </div>

                  <div className="space-y-2.5">
                    {[...overdueReminders, ...upcomingReminders]
                      .slice(0, 3)
                      .map((rem) => {
                        const pet = pets.find((p) => p.id === rem.pet_id);
                        return (
                          <div
                            key={rem.id}
                            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                              rem.status === "OVERDUE"
                                ? "bg-rose-50/70 border-rose-200"
                                : rem.status === "DUE_TODAY"
                                ? "bg-amber-50/70 border-amber-200"
                                : "bg-slate-50 border-slate-200"
                            }`}
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-slate-900">
                                  {rem.title}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    rem.status === "OVERDUE"
                                      ? "bg-rose-100 text-rose-800"
                                      : rem.status === "DUE_TODAY"
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-sky-100 text-sky-800"
                                  }`}
                                >
                                  {rem.status.replace("_", " ")}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600">
                                {pet?.name} • Due {formatDate(rem.due_date)}
                              </div>
                            </div>
                            <Link
                              href="/account/reminders"
                              className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 shrink-0"
                            >
                              Update
                            </Link>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Recent Health Activities */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-soft space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-serif font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-teal-600" />
                    <span>Recent Health Activities</span>
                  </h2>
                  <Link
                    href="/account/timeline"
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    Full Timeline →
                  </Link>
                </div>

                <div className="space-y-3">
                  {healthRecords.slice(0, 4).map((hr) => {
                    const pet = pets.find((p) => p.id === hr.pet_id);
                    return (
                      <div
                        key={hr.id}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-800">
                              {hr.category.replace("_", " ")}
                            </span>
                            <span className="text-xs font-semibold text-slate-500">
                              {pet?.name}
                            </span>
                          </div>
                          <div className="font-bold text-sm text-slate-900">
                            {hr.title}
                          </div>
                          {hr.vet_or_clinic_name && (
                            <div className="text-xs text-slate-500">
                              {hr.vet_or_clinic_name}
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 shrink-0">
                          {formatDate(hr.record_date)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right column: Upcoming Appointment + Pets + AI Assistant */}
            <div className="lg:col-span-5 space-y-6">
              {/* Upcoming Appointment */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-soft space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-serif font-bold text-slate-900 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-sky-600" />
                    <span>Upcoming Appointment</span>
                  </h2>
                  <Link
                    href="/account/bookings"
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    All bookings →
                  </Link>
                </div>

                {upcomingApt ? (
                  <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-slate-800">
                        {upcomingApt.reference_code}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                        {upcomingApt.status}
                      </span>
                    </div>
                    <div className="font-bold text-base text-slate-900">
                      {upcomingApt.pet?.name} — {upcomingApt.service?.name}
                    </div>
                    <div className="text-xs text-slate-600 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-sky-600" />
                      <span>
                        {formatDate(upcomingApt.scheduled_date)} at{" "}
                        {formatTime(upcomingApt.start_time)}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-teal-800 pt-1">
                      Estimated Total: {formatCurrency(upcomingApt.total_amount)}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 space-y-2">
                    <p className="text-xs text-slate-500">
                      No upcoming appointments scheduled.
                    </p>
                    <Link
                      href="/booking"
                      className="inline-block px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                    >
                      Book Grooming / Care
                    </Link>
                  </div>
                )}
              </div>

              {/* AI Assistant Quick Card */}
              <div className="bg-gradient-to-br from-sky-50 to-teal-50 p-6 rounded-3xl border border-teal-200 space-y-3">
                <div className="flex items-center gap-2 text-teal-900 font-bold text-base">
                  <Sparkles className="w-5 h-5 text-teal-600" />
                  <span>AI Pet Care Assistant</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Ask questions about Milo or Bruno&apos;s stored vaccination history,
                  upcoming reminders, or prepare questions for your next vet visit.
                </p>
                <Link
                  href="/assistant"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm"
                >
                  <span>Open AI Assistant</span>
                </Link>
              </div>

              {/* Pets quick list */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-soft space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-serif font-bold text-slate-900">
                    Your Pets
                  </h2>
                  <Link
                    href="/account/pets"
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    Manage & Share →
                  </Link>
                </div>

                <div className="space-y-3">
                  {pets.map((pet) => (
                    <Link
                      key={pet.id}
                      href={`/account/pets/${pet.id}`}
                      className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 hover:border-teal-300 transition-colors"
                    >
                      <img
                        src={
                          pet.photo_url ||
                          "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=200"
                        }
                        alt={pet.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-sm text-slate-900 truncate">
                          {pet.name} ({pet.species})
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {pet.breed} • {pet.weight_kg} kg
                        </div>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
