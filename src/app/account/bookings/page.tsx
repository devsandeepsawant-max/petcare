"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AccountSubNav from "@/components/layout/AccountSubNav";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge, BadgeVariant } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/Card";
import globalStore from "@/lib/data/store";
import { Pet } from "@/lib/types";
import { formatCurrency, formatDate, formatTime } from "@/lib/utils";
import { Calendar, CheckCircle2 } from "lucide-react";

export default function BookingsHistoryPage() {
  const session = globalStore.getSession();
  const customer =
    globalStore.getCustomerByUserId(session.userId) ||
    globalStore.getCustomers()[0];
  const [pets, setPets] = useState<Pet[]>(() =>
    globalStore.getPetsByCustomerId(customer.id)
  );
  const [appointments, setAppointments] = useState(() =>
    globalStore.getAppointments({ customerId: customer.id })
  );
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    fetch("/api/pets")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.pets) setPets(data.pets);
      })
      .catch(() => {});
    fetch("/api/bookings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.appointments) setAppointments(data.appointments);
      })
      .catch(() => {});
  }, []);

  const handleCancelBooking = async (id: string, scheduledDate: string) => {
    const aptTime = new Date(scheduledDate).getTime();
    const now = Date.now();
    const diffHours = (aptTime - now) / (1000 * 60 * 60);

    const promptText =
      diffHours < 24
        ? "Notice: This appointment is scheduled within 24 hours. Under studio policy, late cancellation may incur a fee. Proceed?"
        : "Are you sure you want to cancel this booking?";

    if (!confirm(promptText)) return;

    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          status: "CANCELLED",
          reason: "Cancelled by pet parent",
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to cancel booking.");
        return;
      }
      const listRes = await fetch("/api/bookings");
      if (listRes.ok) {
        const data = await listRes.json();
        setAppointments(data.appointments || []);
      }
      setActionMessage("Appointment successfully cancelled.");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const getStatusVariant = (status: string): BadgeVariant => {
    switch (status) {
      case "CONFIRMED":
        return "emerald";
      case "PENDING":
        return "amber";
      case "CHECKED_IN":
      case "IN_PROGRESS":
        return "sky";
      case "COMPLETED":
        return "teal";
      case "CANCELLED":
        return "rose";
      default:
        return "slate";
    }
  };

  return (
    <>
      <Navbar />

      <main id="main-content" className="flex-1 py-10 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <PageHeader
            backHref="/account"
            title="Booking History & Appointments"
            subtitle="Track upcoming grooming, vet visits, and marketplace service requests."
            icon={Calendar}
            actions={
              <Link
                href="/booking"
                className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-soft"
              >
                <Calendar className="w-4 h-4" />
                <span>Book New Session</span>
              </Link>
            }
          />

          <AccountSubNav
            petsCount={pets.length}
            bookingsCount={appointments.length}
          />

          {actionMessage && (
            <div
              role="status"
              className="p-4 rounded-2xl bg-teal-50 text-teal-800 border border-teal-200 text-xs flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{actionMessage}</span>
            </div>
          )}

          {appointments.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No Booking Records Found"
              description="You haven't scheduled any grooming or care appointments yet."
              action={
                <Link
                  href="/marketplace"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                >
                  Explore Service Marketplace
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {appointments.map((apt) => (
                <Card key={apt.id} className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold bg-slate-100 px-2.5 py-1 rounded-lg text-slate-800">
                        {apt.reference_code}
                      </span>
                      <Badge variant={getStatusVariant(apt.status)}>
                        {apt.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <div className="text-xs text-slate-500">
                      Booked on: {new Date(apt.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-[11px] text-slate-400 font-semibold uppercase">
                        Pet &amp; Service
                      </div>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {apt.pet?.name} ({apt.pet?.size_category})
                      </div>
                      <div className="text-xs text-slate-600">
                        {apt.service_name_override || apt.service?.name}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-400 font-semibold uppercase">
                        Scheduled Time
                      </div>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {formatDate(apt.scheduled_date)}
                      </div>
                      <div className="text-xs text-slate-600">
                        {formatTime(apt.start_time)} – {formatTime(apt.end_time)}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-400 font-semibold uppercase">
                        Provider / Stylist
                      </div>
                      <div className="font-bold text-slate-900 mt-0.5">
                        {apt.provider_name_override ||
                          apt.groomer?.name ||
                          "Assigned on arrival"}
                      </div>
                      {apt.special_instructions && (
                        <div className="text-xs text-slate-500 italic truncate">
                          &ldquo;{apt.special_instructions}&rdquo;
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col justify-center sm:items-end">
                      <div className="text-[11px] text-slate-400 font-semibold uppercase">
                        Estimated Total
                      </div>
                      <div className="text-xl font-bold font-serif text-teal-800 mt-0.5">
                        {formatCurrency(apt.total_amount)}
                      </div>
                      {apt.status !== "CANCELLED" &&
                        apt.status !== "COMPLETED" && (
                          <button
                            onClick={() =>
                              handleCancelBooking(apt.id, apt.scheduled_date)
                            }
                            className="text-xs text-rose-600 font-semibold mt-2 hover:underline"
                          >
                            Cancel Appointment
                          </button>
                        )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}
