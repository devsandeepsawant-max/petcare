"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { formatCurrency, generateBookingReference } from "@/lib/utils";
import {
  ArrowLeft,
  MapPin,
  Phone,
  Mail,
  Clock,
  Star,
  CheckCircle2,
  AlertCircle,
  Calendar,
} from "lucide-react";

export default function ProviderDetailPage() {
  const params = useParams();
  const providerId = params?.id as string;
  const provider = globalStore.getProviderById(providerId);
  const pets = globalStore.getAllPets();
  const session = globalStore.getSession();
  const customer =
    globalStore.getCustomerByUserId(session.userId) ||
    globalStore.getCustomers()[0];

  const [selectedServiceId, setSelectedServiceId] = useState(
    provider?.services[0]?.id || ""
  );
  const [petId, setPetId] = useState(pets[0]?.id || "");
  const [date, setDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [time, setTime] = useState("10:00");
  const [notes, setNotes] = useState("");
  const [bookingRef, setBookingRef] = useState("");
  const [error, setError] = useState("");

  if (!provider) {
    return (
      <>
        <Navbar />
        <main className="flex-1 py-20 text-center text-sm text-slate-600">
          Provider not found.{" "}
          <Link href="/marketplace" className="text-teal-700 underline">
            Return to Marketplace
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  const selectedService =
    provider.services.find((s) => s.id === selectedServiceId) ||
    provider.services[0];

  const handleBookRequest = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!petId || !selectedService) {
      setError("Please select a pet and service.");
      return;
    }

    const [h, m] = time.split(":").map(Number);
    const endTotal = h * 60 + m + (selectedService.duration_mins || 45);
    const endTime = `${Math.floor(endTotal / 60)
      .toString()
      .padStart(2, "0")}:${(endTotal % 60).toString().padStart(2, "0")}`;

    const pet = pets.find((p) => p.id === petId);
    const ref = generateBookingReference();

    try {
      globalStore.createAppointment({
        reference_code: ref,
        customer_id: customer.id,
        pet_id: petId,
        provider_id: provider.id,
        service_id: "b0000000-0000-0000-0000-000000000001",
        service_name_override: selectedService.name,
        provider_name_override: provider.name,
        scheduled_date: date,
        start_time: time,
        end_time: endTime,
        status: "PENDING",
        pet_size: pet?.size_category || "SMALL",
        base_price: selectedService.price_inr,
        addons_total: 0,
        total_amount: selectedService.price_inr,
        deposit_amount: 0,
        special_instructions: notes || undefined,
        is_demo: true,
      });
      setBookingRef(ref);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Marketplace</span>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left: Provider Profile */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-soft">
                <div className="aspect-[16/9] relative">
                  <img
                    src={provider.image_url}
                    alt={provider.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-4 left-4 text-xs font-bold px-3 py-1 rounded-full bg-white/95 text-slate-800 shadow-sm">
                    {provider.is_demo
                      ? "Demo Seeded Listing"
                      : "Verified Provider"}
                  </span>
                </div>

                <div className="p-6 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                        {provider.category.replace(/_/g, " ")}
                      </span>
                      <h1 className="text-2xl font-serif font-bold text-slate-900">
                        {provider.name}
                      </h1>
                    </div>
                    <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-xs font-bold">
                      <Star className="w-4 h-4 fill-amber-500" />
                      <span>
                        {provider.rating} ({provider.review_count})
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {provider.description}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-600">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                      <span>{provider.address}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>{provider.availability_hours}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-teal-600 shrink-0" />
                      <span>{provider.phone}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-sky-600 shrink-0" />
                      <span>{provider.email}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Services Menu */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-soft space-y-4">
                <h2 className="text-lg font-serif font-bold text-slate-900">
                  Available Services &amp; Pricing
                </h2>
                <div className="space-y-3">
                  {provider.services.map((svc) => (
                    <div
                      key={svc.id}
                      onClick={() => setSelectedServiceId(svc.id)}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center justify-between ${
                        selectedServiceId === svc.id
                          ? "border-teal-600 bg-teal-50/50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div>
                        <div className="font-bold text-sm text-slate-900">
                          {svc.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {svc.description} • ~{svc.duration_mins} mins
                        </div>
                      </div>
                      <div className="font-bold text-teal-800 text-base">
                        {formatCurrency(svc.price_inr)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Booking Request Form */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-soft space-y-5 sticky top-24">
                <h2 className="text-lg font-serif font-bold text-slate-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-teal-600" />
                  <span>Request Appointment</span>
                </h2>

                {bookingRef ? (
                  <div className="p-6 rounded-2xl bg-teal-50 border border-teal-200 text-center space-y-3">
                    <CheckCircle2 className="w-10 h-10 text-teal-600 mx-auto" />
                    <h3 className="font-bold text-slate-900">
                      Booking Request Submitted!
                    </h3>
                    <div className="font-mono text-sm font-bold text-teal-800 bg-white px-3 py-1.5 rounded-lg border border-teal-200 inline-block">
                      Ref: {bookingRef}
                    </div>
                    <p className="text-xs text-slate-600">
                      Your appointment is now visible in Booking History and on your Pet Health Timeline.
                    </p>
                    <div className="flex flex-col gap-2 pt-2">
                      <Link
                        href="/account/bookings"
                        className="py-2.5 rounded-xl bg-teal-600 text-white text-xs font-semibold"
                      >
                        View Booking History
                      </Link>
                      <Link
                        href="/account/timeline"
                        className="py-2.5 rounded-xl border border-teal-300 text-teal-800 text-xs font-semibold"
                      >
                        View Pet Health Timeline
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleBookRequest} className="space-y-4 text-xs">
                    {error && (
                      <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">
                        Select Pet *
                      </label>
                      <select
                        value={petId}
                        onChange={(e) => setPetId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                      >
                        {pets.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.breed})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">
                        Selected Service
                      </label>
                      <select
                        value={selectedServiceId}
                        onChange={(e) => setSelectedServiceId(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                      >
                        {provider.services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({formatCurrency(s.price_inr)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">
                          Date *
                        </label>
                        <input
                          type="date"
                          required
                          min={new Date().toISOString().split("T")[0]}
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="font-semibold text-slate-700">
                          Time Slot *
                        </label>
                        <select
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white"
                        >
                          <option value="09:00">09:00 AM</option>
                          <option value="10:00">10:00 AM</option>
                          <option value="11:30">11:30 AM</option>
                          <option value="14:00">02:00 PM</option>
                          <option value="16:00">04:00 PM</option>
                          <option value="17:30">05:30 PM</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-slate-700">
                        Notes for Provider
                      </label>
                      <textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Share temperament or visit goals..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-300"
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-soft transition-colors"
                    >
                      Submit Booking Request
                    </button>

                    {provider.category === "GROOMING" && (
                      <Link
                        href="/booking"
                        className="block text-center text-[11px] text-teal-700 font-semibold hover:underline pt-1"
                      >
                        Or use full 10-step Grooming Wizard →
                      </Link>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}

