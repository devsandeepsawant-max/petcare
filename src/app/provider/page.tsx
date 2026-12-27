"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { Appointment, AppointmentStatus } from "@/lib/types";
import { formatCurrency, formatDate, formatTime } from "@/lib/utils";
import {
  Store,
  Scissors,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Calendar,
  Save,
  XCircle,
  Lock,
} from "lucide-react";

export default function ProviderDashboardPage() {
  const router = useRouter();
  const [authUser, setAuthUser] = useState<{
    full_name: string;
    role: string;
  } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const providers = globalStore.getProviders();
  const [provider, setProvider] = useState(providers[0]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [availHours, setAvailHours] = useState(provider.availability_hours);
  const [savedMsg, setSavedMsg] = useState("");
  const [actionError, setActionError] = useState("");

  const loadBookings = async () => {
    const res = await fetch("/api/bookings?scope=all", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setAppointments(data.appointments || []);
    }
  };

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const user = data?.user;
        setAuthUser(user || null);
        setAuthChecked(true);
        const role = (user?.role || "pet_parent").toLowerCase();
        if (!["provider", "groomer", "admin"].includes(role)) {
          router.replace(role === "veterinarian" ? "/vet" : "/account");
          return;
        }
        loadBookings().catch(() => {});
      })
      .catch(() => setAuthChecked(true));
  }, [router]);

  const handleStatusUpdate = async (
    id: string,
    status: AppointmentStatus,
    reason?: string
  ) => {
    setActionError("");
    const res = await fetch("/api/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, reason }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setActionError(data.error || "Failed to update booking status.");
      return;
    }
    await loadBookings();
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = { ...provider, availability_hours: availHours };
    globalStore.saveProvider(updated);
    setProvider(updated);
    setSavedMsg("Provider availability & listing updated.");
    setTimeout(() => setSavedMsg(""), 2500);
  };

  if (!authChecked) {
    return (
      <>
        <Navbar />
        <main className="flex-1 py-16 text-center text-sm text-slate-500">
          Verifying Service Provider permissions...
        </main>
        <Footer />
      </>
    );
  }

  const role = (authUser?.role || "pet_parent").toLowerCase();
  if (!["provider", "groomer", "admin"].includes(role)) {
    return (
      <>
        <Navbar />
        <main className="flex-1 py-16 px-4 text-center max-w-lg mx-auto space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-serif font-bold text-slate-900">
            Provider Access Required
          </h1>
          <p className="text-xs text-slate-600">
            Your active role ({authUser?.role || "pet_parent"}) does not have permission to access Service Provider controls.
          </p>
          <Link
            href="/account"
            className="inline-block px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-semibold"
          >
            Go to Pet Parent Hub
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-soft">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-400">
                Service Provider Portal
              </span>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold">
                {provider.name}
              </h1>
              <p className="text-xs text-slate-300">
                Signed in as: <strong>{authUser?.full_name}</strong> ({authUser?.role}) •{" "}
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

          {actionError && (
            <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs">
              {actionError}
            </div>
          )}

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
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            apt.status === "CONFIRMED"
                              ? "bg-emerald-100 text-emerald-800"
                              : apt.status === "PENDING"
                              ? "bg-amber-100 text-amber-800"
                              : apt.status === "REJECTED" || apt.status === "CANCELLED"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-sky-100 text-sky-800"
                          }`}
                        >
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
                      {apt.special_instructions && (
                        <div className="text-xs text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                          Instructions: {apt.special_instructions}
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500">
                        Note: Private medical records remain restricted unless explicitly shared by owner.
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {apt.status === "PENDING" && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(apt.id, "CONFIRMED")}
                            className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                          >
                            Confirm Booking
                          </button>
                          <button
                            onClick={() =>
                              handleStatusUpdate(
                                apt.id,
                                "REJECTED",
                                "Rejected by provider"
                              )
                            }
                            className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}
                      {apt.status === "CONFIRMED" && (
                        <>
                          <button
                            onClick={() => handleStatusUpdate(apt.id, "COMPLETED")}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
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
                            className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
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
