"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { formatDate, formatTime } from "@/lib/utils";
import {
  Activity,
  ArrowLeft,
  Bell,
  Calendar,
  FileText,
  Scissors,
  CheckCircle2,
  AlertCircle,
  Clock,
  Plus,
} from "lucide-react";

export default function PetHealthTimelinePage() {
  const pets = globalStore.getAllPets();
  const [selectedPet, setSelectedPet] = useState<string>("ALL");
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");

  const allEvents = globalStore.getTimelineEvents(selectedPet);
  const filteredEvents = allEvents.filter((ev) => {
    if (sourceFilter !== "ALL" && ev.source !== sourceFilter) return false;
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "OVERDUE":
        return "bg-rose-100 text-rose-800 border-rose-200";
      case "DUE_TODAY":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "UPCOMING":
      case "CONFIRMED":
        return "bg-sky-100 text-sky-800 border-sky-200";
      case "COMPLETED":
        return "bg-teal-100 text-teal-800 border-teal-200";
      case "CANCELLED":
        return "bg-slate-200 text-slate-600 border-slate-300";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <Link
                href="/account"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-700"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Pet Parent Dashboard</span>
              </Link>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center">
                  <Activity className="w-5 h-5" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
                  Unified Pet Health Timeline
                </h1>
              </div>
              <p className="text-xs text-slate-500">
                Chronological view of vaccinations, medications, vet visits, grooming sessions, and smart reminders.
              </p>
            </div>

            <div className="flex items-center gap-2">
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
            </div>
          </div>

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
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                Filter by Pet
              </label>
              <select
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

            <div className="flex-1">
              <label className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                Event Source
              </label>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-medium"
              >
                <option value="ALL">All Care Events</option>
                <option value="HEALTH_RECORD">Health Records & Vaccines</option>
                <option value="REMINDER">Smart Reminders</option>
                <option value="APPOINTMENT">Appointments</option>
                <option value="GROOMING_SESSION">Grooming Sessions</option>
              </select>
            </div>
          </div>

          {/* Chronological Timeline */}
          {filteredEvents.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-2">
              <Activity className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-900">
                No Timeline Events Found
              </h3>
              <p className="text-xs text-slate-500">
                Try changing filters or add a health record / reminder.
              </p>
            </div>
          ) : (
            <div className="relative pl-6 sm:pl-8 space-y-6 before:content-[''] before:absolute before:left-2.5 sm:before:left-3.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
              {filteredEvents.map((event) => {
                const Icon = getSourceIcon(event.source);
                const isOverdue = event.status === "OVERDUE";
                const isDueToday = event.status === "DUE_TODAY";

                return (
                  <div key={event.id} className="relative">
                    {/* Timeline Node Dot */}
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
                      <Icon className="w-3 h-3" />
                    </div>

                    {/* Event Card */}
                    <div
                      className={`bg-white p-5 rounded-2xl border shadow-sm space-y-2.5 transition-all hover:shadow-soft ${
                        isOverdue
                          ? "border-rose-300 bg-rose-50/20"
                          : "border-slate-200"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                            {event.pet_name}
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            {event.category.replace(/_/g, " ")}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(
                              event.status
                            )}`}
                          >
                            {event.status.replace("_", " ")}
                          </span>
                        </div>

                        <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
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

