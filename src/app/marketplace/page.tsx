"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import { formatCurrency } from "@/lib/utils";
import {
  Search,
  MapPin,
  Star,
  ShieldCheck,
  Clock,
  Phone,
  ArrowRight,
  Stethoscope,
} from "lucide-react";

const CATEGORIES = [
  { key: "ALL", label: "All Services" },
  { key: "VETERINARY_CLINIC", label: "Veterinary Clinics" },
  { key: "GROOMING", label: "Grooming" },
  { key: "PET_BOARDING", label: "Pet Boarding" },
  { key: "PET_WALKING", label: "Pet Walking" },
  { key: "PET_TRAINING", label: "Pet Training" },
];

export default function MarketplacePage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [city, setCity] = useState("ALL");
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [minRating, setMinRating] = useState<number>(0);

  const providers = globalStore
    .getProviders({ category, city, search })
    .filter((p) => (maxPrice > 0 ? p.starting_price_inr <= maxPrice : true))
    .filter((p) => (minRating > 0 ? p.rating >= minRating : true));

  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 lg:py-14 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Header */}
          <div className="max-w-3xl space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-full">
              Pet Care Marketplace
            </span>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 pt-1">
              Discover Vets, Groomers, Boarding &amp; Walkers
            </h1>
            <p className="text-sm text-slate-600">
              Browse curated pet-care providers across India. Seeded demo listings are clearly marked separately from verified providers.
            </p>
          </div>

          {/* Search & Filters */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 relative">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search clinics, grooming, boarding, city, or service..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-teal-600"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              </div>

              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-label="Filter by city"
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="ALL">All Cities (India)</option>
                <option value="Bangalore">Bangalore</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi NCR">Delhi NCR</option>
                <option value="Pune">Pune</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                aria-label="Filter by maximum price"
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                <option value={0}>Any Starting Price</option>
                <option value={500}>Under ₹500</option>
                <option value={1000}>Under ₹1,000</option>
                <option value={1500}>Under ₹1,500</option>
              </select>
              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                aria-label="Filter by minimum rating"
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
              >
                <option value={0}>Any Rating</option>
                <option value={4.5}>4.5★ &amp; above</option>
                <option value={4.8}>4.8★ &amp; above</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.key}
                  onClick={() => setCategory(cat.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    category === cat.key
                      ? "bg-teal-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Results Grid */}
          {providers.length === 0 ? (
            <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-2">
              <Stethoscope className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-900">No Providers Found</h3>
              <p className="text-xs text-slate-500">
                Try clearing your search or selecting another city/category.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {providers.map((provider) => (
                <div
                  key={provider.id}
                  className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-soft hover:shadow-hover transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/10] relative overflow-hidden">
                      <img
                        src={provider.image_url}
                        alt={provider.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2.5 py-1 rounded-full shadow-sm ${
                            provider.is_verified && !provider.is_demo
                              ? "bg-teal-600 text-white"
                              : "bg-white/95 text-slate-800"
                          }`}
                        >
                          {provider.is_demo
                            ? "Demo Seeded Provider"
                            : "Verified Provider"}
                        </span>
                      </div>
                      <div className="absolute bottom-3 right-3 bg-white/95 px-2.5 py-1 rounded-full text-xs font-bold text-amber-600 flex items-center gap-1 shadow-sm">
                        <Star className="w-3.5 h-3.5 fill-amber-500" />
                        <span>{provider.rating}</span>
                        <span className="text-slate-400 font-normal">
                          ({provider.review_count})
                        </span>
                      </div>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                        {provider.category.replace(/_/g, " ")}
                      </div>
                      <h2 className="text-lg font-bold font-serif text-slate-900">
                        {provider.name}
                      </h2>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {provider.description}
                      </p>
                      <div className="text-xs text-slate-500 space-y-1 pt-1">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          <span className="truncate">{provider.address}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          <span>{provider.availability_hours}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <div>
                      <div className="text-[10px] uppercase font-semibold text-slate-400">
                        Starting from
                      </div>
                      <div className="text-lg font-bold font-serif text-slate-900">
                        {formatCurrency(provider.starting_price_inr)}
                      </div>
                    </div>

                    <Link
                      href={`/marketplace/${provider.id}`}
                      className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1 shadow-sm"
                    >
                      <span>View &amp; Book</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
}

