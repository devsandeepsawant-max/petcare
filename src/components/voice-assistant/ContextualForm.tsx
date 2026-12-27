"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Calendar, Stethoscope, HeartPulse, X, Check } from "lucide-react";
import { ContextualFormType } from "@/services/petCareAIService";

export function ContextualForm({
  formType,
  onClose,
  onSubmitSummary,
}: {
  formType: ContextualFormType;
  onClose: () => void;
  onSubmitSummary: (summaryPrompt: string) => void;
}) {
  // Grooming fields
  const [petName, setPetName] = useState("");
  const [petType, setPetType] = useState("Dog");
  const [breed, setBreed] = useState("");
  const [groomingService, setGroomingService] = useState("Full Grooming");
  const [date, setDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [time, setTime] = useState("10:00 AM");
  const [location, setLocation] = useState("Bangalore");

  // Vet fields
  const [consultType, setConsultType] = useState("General Checkup");

  // Health query fields
  const [petAge, setPetAge] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [duration, setDuration] = useState("");

  if (!formType) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formType === "grooming") {
      onSubmitSummary(
        `Grooming request for ${petName || "my pet"} (${petType}, ${
          breed || "Mixed"
        }): ${groomingService} on ${date} at ${time} in ${location}.`
      );
    } else if (formType === "vet") {
      onSubmitSummary(
        `Find a veterinarian in ${location} for my ${petType} (${consultType}) on ${date}.`
      );
    } else if (formType === "health") {
      onSubmitSummary(
        `Health question for ${petName || "my pet"} (Age: ${
          petAge || "unknown"
        }): Symptoms: ${symptoms}. Duration: ${duration}.`
      );
    }
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      className="w-full max-w-2xl mx-auto rounded-2xl bg-slate-900/75 backdrop-blur-xl border border-cyan-400/30 p-4 sm:p-5 shadow-[0_0_30px_rgba(34,211,238,0.15)] text-left"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-xs font-bold text-cyan-200 uppercase tracking-wider">
          {formType === "grooming" && <Calendar className="w-4 h-4 text-cyan-400" />}
          {formType === "vet" && <Stethoscope className="w-4 h-4 text-cyan-400" />}
          {formType === "health" && <HeartPulse className="w-4 h-4 text-cyan-400" />}
          <span>
            {formType === "grooming" && "Book Grooming Details"}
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

      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        {formType === "grooming" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="cf-pet-name" className="text-slate-300 block mb-1">
                Pet Name
              </label>
              <input
                id="cf-pet-name"
                type="text"
                required
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder="e.g. Milo"
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
              />
            </div>
            <div>
              <label htmlFor="cf-pet-type" className="text-slate-300 block mb-1">
                Pet Type &amp; Breed
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  id="cf-pet-type"
                  value={petType}
                  onChange={(e) => setPetType(e.target.value)}
                  className="px-2 py-2 rounded-xl bg-slate-900 border border-white/15 text-white"
                >
                  <option value="Dog">Dog</option>
                  <option value="Cat">Cat</option>
                </select>
                <input
                  aria-label="Breed"
                  type="text"
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  placeholder="Breed"
                  className="px-2.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400"
                />
              </div>
            </div>
            <div>
              <label htmlFor="cf-service" className="text-slate-300 block mb-1">
                Grooming Service
              </label>
              <select
                id="cf-service"
                value={groomingService}
                onChange={(e) => setGroomingService(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-white"
              >
                <option value="Basic Bath & Dry">Basic Bath &amp; Dry</option>
                <option value="Full Grooming">Full Grooming</option>
                <option value="De-shedding">De-shedding Treatment</option>
                <option value="Nail & Paw Care">Nail &amp; Paw Care</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label htmlFor="cf-date" className="text-slate-300 block mb-1">
                  Date
                </label>
                <input
                  id="cf-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl bg-white/10 border border-white/15 text-white"
                />
              </div>
              <div>
                <label htmlFor="cf-time" className="text-slate-300 block mb-1">
                  Time
                </label>
                <select
                  id="cf-time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-2 py-2 rounded-xl bg-slate-900 border border-white/15 text-white"
                >
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="12:00 PM">12:00 PM</option>
                  <option value="03:00 PM">03:00 PM</option>
                  <option value="05:00 PM">05:00 PM</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cf-location" className="text-slate-300 block mb-1">
                Location
              </label>
              <input
                id="cf-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-white"
              />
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
                Current Location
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
                Type of Consultation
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
                <option value="Emergency">Emergency</option>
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
                value={petName}
                onChange={(e) => setPetName(e.target.value)}
                placeholder="e.g. Bruno"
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
            className="px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold inline-flex items-center gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Send to PetCare AI</span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}

