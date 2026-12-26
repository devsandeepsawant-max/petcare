"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { AppointmentStatus } from "@/lib/types";
import { formatCurrency, formatDate, formatTime } from "@/lib/utils";
import {
  Store,
  Scissors,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Calendar,
  Save,
} from "lucide-react";

export default function ProviderDashboardPage() {
  const session = globalStore.getSession();
  const providers = globalStore.getProviders();
  const [provider, setProvider] = useState(providers[0]);
  const [appointments, setAppointments] = useState(globalStore.getAppointments());
  const [availHours, setAvailHours] = useState(provider.availability_hours);
  const [savedMsg, setSavedMsg] = useState("");

  const handleStatusUpdate = (
    id: string,
    status: AppointmentStatus,
    reason?: string
  ) => {
    globalStore.updateAppointmentStatus(id, status, reason);
    setAppointments(globalStore.getAppointments());
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = { ...provider, availability_hours: availHours };
    globalStore.saveProvider(updated);
    setProvider(updated);
    setSavedMsg("Provider availability & listing updated.");
    setTimeout(() => setSavedMsg(""), 2500);
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-soft">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                Service Provider &amp; Vet Portal
              </span>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold">
                {provider.name}
              </h1>
              <p className="text-xs text-slate-300">
                Logged in as: <strong>{session.profile.full_name}</strong> ({session.role}) •{" "}
                {provider.city}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/groomer"
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Scissors className="w-4 h-4" />
                <span>Open Grooming Workstation</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Booking Requests */}
            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 shadow-soft space-y-4">
              <h2 className="text-lg font-serif font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-teal-600" />
                <span>Incoming Booking Requests ({appointments.length})</span>
              </h2>

              <div className="space-y-3">
                {appointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-white px-2 py-0.5 rounded border border-slate-200">
                          {apt.reference_code}
                        </span>
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800">
                          {apt.status}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-slate-900">
                        {formatCurrency(apt.total_amount)}
                      </span>
                    </div>

                    <div className="text-xs space-y-1">
                      <div className="font-bold text-sm text-slate-900">
                        {apt.pet?.name} ({apt.pet?.breed}) —{" "}
                        {apt.service_name_override || apt.service?.name}
                      </div>
                      <div className="text-slate-600">
                        {formatDate(apt.scheduled_date)} at{" "}
                        {formatTime(apt.start_time)} • Parent:{" "}
                        {apt.customer?.full_name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Note: Private medical records remain restricted unless explicitly shared by owner.
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {apt.status === "PENDING" && (
                        <button
                          onClick={() => handleStatusUpdate(apt.id, "CONFIRMED")}
                          className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                        >
                          Confirm
                        </button>
                      )}
                      {apt.status !== "COMPLETED" && apt.status !== "CANCELLED" && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(apt.id, "COMPLETED")}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold"
                          >
                            Mark Completed
                          </button>
                          <button
                            onClick={() =>
                              handleStatusUpdate(
                                apt.id,
                                "CANCELLED",
                                "Cancelled by provider"
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Profile & Availability */}
            <div className="lg:col-span-4 space-y-6">
              <form
                onSubmit={handleSaveProfile}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-soft space-y-4 text-xs"
              >
                <h2 className="text-base font-serif font-bold text-slate-900 flex items-center gap-2">
                  <Store className="w-4 h-4 text-teal-600" />
                  <span>Listing &amp; Availability</span>
                </h2>

                {savedMsg && (
                  <div className="p-2.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200">
                    {savedMsg}
                  </div>
                )}

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">
                    Verification Status
                  </label>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 font-semibold text-slate-800">
                    <ShieldCheck className="w-4 h-4 text-teal-600" />
                    <span>{provider.verification_status}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">
                    Availability Hours
                  </label>
                  <input
                    type="text"
                    value={availHours}
                    onChange={(e) => setAvailHours(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700">
                    Active Service Listings ({provider.services.length})
                  </label>
                  {provider.services.map((s) => (
                    <div
                      key={s.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                    >
                      <span className="font-semibold text-slate-800">{s.name}</span>
                      <span className="font-bold text-teal-700">
                        {formatCurrency(s.price_inr)}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold flex items-center justify-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Availability</span>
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
