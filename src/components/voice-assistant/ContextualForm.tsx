"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Calendar, Stethoscope, HeartPulse, X, Check } from "lucide-react";
import { ContextualFormType } from "@/services/petCareAIService";
import globalStore from "@/lib/data/store";

export interface BookingConfirmedPayload {
  referenceCode: string;
  petName: string;
  serviceName: string;
  date: string;
  time: string;
  totalAmount: number;
}

export function ContextualForm({
  formType,
  onClose,
  onSubmitSummary,
  onBookingConfirmed,
}: {
  formType: ContextualFormType;
  onClose: () => void;
  onSubmitSummary: (summaryPrompt: string) => void;
  onBookingConfirmed?: (booking: BookingConfirmedPayload) => void;
}) {
  const pets = globalStore.getAllPets();
  const services = globalStore.getServices();
  const customer = globalStore.getCustomers()[0];

  const [selectedPetId, setSelectedPetId] = useState(pets[0]?.id || "");
  const [selectedServiceId, setSelectedServiceId] = useState(
    services[1]?.id || services[0]?.id || ""
  );
  const [date, setDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [time, setTime] = useState("10:00");
  const [location, setLocation] = useState("Bangalore");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Vet fields
  const [petType, setPetType] = useState("Dog");
  const [consultType, setConsultType] = useState("General Checkup");

  // Health query fields
  const [petNameInput, setPetNameInput] = useState(pets[0]?.name || "");
  const [petAge, setPetAge] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [duration, setDuration] = useState("");

  if (!formType) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (formType === "grooming") {
      const pet = pets.find((p) => p.id === selectedPetId) || pets[0];
      const service =
        services.find((s) => s.id === selectedServiceId) || services[0];
      if (!pet || !service || !customer) {
        setFormError("Please add a pet profile first before booking.");
        return;
      }

      const tier =
        service.pricing.find((p) => p.pet_size === pet.size_category) ||
        service.pricing[0];
      const durationMins = tier.estimated_duration_mins || 60;
      const [h, m] = time.split(":").map(Number);
      const endTotal = h * 60 + m + durationMins;
      const endTime = `${Math.floor(endTotal / 60)
        .toString()
        .padStart(2, "0")}:${(endTotal % 60).toString().padStart(2, "0")}`;

      setSubmitting(true);
      try {
        const res = await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerId: customer.id,
            petId: pet.id,
            serviceId: service.id,
            scheduledDate: date,
            startTime: time,
            endTime,
            petSize: pet.size_category,
            basePrice: tier.base_price,
            addonsTotal: 0,
            totalAmount: tier.base_price,
            specialInstructions: `Booked via Pawlix Voice Assistant (${location})`,
            paymentMethod: "UPI",
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setFormError(
            data.error || "That slot is already booked. Please pick another time."
          );
          setSubmitting(false);
          return;
        }

        if (onBookingConfirmed) {
          onBookingConfirmed({
            referenceCode: data.appointment.reference_code,
            petName: pet.name,
            serviceName: service.name,
            date,
            time,
            totalAmount: tier.base_price,
          });
        }
        onClose();
      } catch {
        setFormError("Network error creating booking. Please try again.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (formType === "vet") {
      onSubmitSummary(
        `Find a nearby vet in ${location} for my ${petType} (${consultType}) on ${date}.`
      );
      onClose();
      return;
    }

    if (formType === "health") {
      onSubmitSummary(
        `Health question for ${petNameInput || "my pet"} (Age: ${
          petAge || "unknown"
        }): Symptoms: ${symptoms}. Duration: ${duration}.`
      );
      onClose();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      className="w-full max-w-2xl mx-auto rounded-2xl bg-slate-900/80 backdrop-blur-xl border border-cyan-400/35 p-4 sm:p-5 shadow-[0_0_30px_rgba(34,211,238,0.18)] text-left"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-xs font-bold text-cyan-200 uppercase tracking-wider">
          {formType === "grooming" && (
            <Calendar className="w-4 h-4 text-cyan-400" />
          )}
          {formType === "vet" && (
            <Stethoscope className="w-4 h-4 text-cyan-400" />
          )}
          {formType === "health" && (
            <HeartPulse className="w-4 h-4 text-cyan-400" />
          )}
          <span>
            {formType === "grooming" && "Confirm Grooming Booking"}
            {formType === "vet" && "Find a Veterinarian"}
            {formType === "health" && "Pet Health Context"}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss contextual form"
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {formError && (
        <div className="mb-3 p-2.5 rounded-xl bg-rose-950/70 border border-rose-400/40 text-xs text-rose-200">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        {formType === "grooming" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="cf-pet-select" className="text-slate-300 block mb-1">
                Select Pet
              </label>
              <select
                id="cf-pet-select"
                value={selectedPetId}
                onChange={(e) => setSelectedPetId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-white"
              >
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.breed} • {p.size_category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cf-service" className="text-slate-300 block mb-1">
                Grooming Service
              </label>
              <select
                id="cf-service"
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-white"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} (from ₹{Math.min(...s.pricing.map((p) => p.base_price))})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cf-date" className="text-slate-300 block mb-1">
                Preferred Date
              </label>
              <input
                id="cf-date"
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white"
              />
            </div>

            <div>
              <label htmlFor="cf-time" className="text-slate-300 block mb-1">
                Preferred Time
              </label>
              <select
                id="cf-time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-white"
              >
                <option value="09:30">09:30 AM</option>
                <option value="10:00">10:00 AM</option>
                <option value="12:00">12:00 PM</option>
                <option value="15:00">03:00 PM</option>
                <option value="17:00">05:00 PM</option>
              </select>
            </div>
          </div>
        )}

        {formType === "vet" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="cf-vet-pet" className="text-slate-300 block mb-1">
                Pet Type
              </label>
              <select
                id="cf-vet-pet"
                value={petType}
                onChange={(e) => setPetType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-white"
              >
                <option value="Dog">Dog</option>
                <option value="Cat">Cat</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label htmlFor="cf-vet-loc" className="text-slate-300 block mb-1">
                City / Location
              </label>
              <input
                id="cf-vet-loc"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white"
              />
            </div>
            <div>
              <label htmlFor="cf-vet-type" className="text-slate-300 block mb-1">
                Consultation Type
              </label>
              <select
                id="cf-vet-type"
                value={consultType}
                onChange={(e) => setConsultType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-white"
              >
                <option value="General Checkup">General Checkup</option>
                <option value="Vaccination">Vaccination</option>
                <option value="Skin / Ear Care">Skin / Ear Care</option>
              </select>
            </div>
            <div>
              <label htmlFor="cf-vet-date" className="text-slate-300 block mb-1">
                Preferred Date
              </label>
              <input
                id="cf-vet-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white"
              />
            </div>
          </div>
        )}

        {formType === "health" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="cf-h-name" className="text-slate-300 block mb-1">
                Pet Name
              </label>
              <input
                id="cf-h-name"
                type="text"
                required
                value={petNameInput}
                onChange={(e) => setPetNameInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white"
              />
            </div>
            <div>
              <label htmlFor="cf-h-age" className="text-slate-300 block mb-1">
                Pet Age
              </label>
              <input
                id="cf-h-age"
                type="text"
                value={petAge}
                onChange={(e) => setPetAge(e.target.value)}
                placeholder="e.g. 2 years"
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white"
              />
            </div>
            <div>
              <label htmlFor="cf-h-symp" className="text-slate-300 block mb-1">
                Observed Symptoms
              </label>
              <input
                id="cf-h-symp"
                type="text"
                required
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="e.g. Mild ear scratching"
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white"
              />
            </div>
            <div>
              <label htmlFor="cf-h-dur" className="text-slate-300 block mb-1">
                Duration
              </label>
              <input
                id="cf-h-dur"
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 2 days"
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-white/10 text-slate-300 hover:bg-white/20"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold inline-flex items-center gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>
              {formType === "grooming"
                ? submitting
                  ? "Booking..."
                  : "Confirm & Book Slot"
                : "Send to Pawlix"}
            </span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}
