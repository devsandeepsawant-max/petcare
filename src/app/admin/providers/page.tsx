"use client";

import { useState } from "react";
import globalStore from "@/lib/data/store";
import { ServiceProvider } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { ShieldCheck, CheckCircle2, MapPin, Store } from "lucide-react";

export default function AdminProvidersPage() {
  const [providers, setProviders] = useState<ServiceProvider[]>(
    globalStore.getProviders()
  );

  const handleToggleVerify = (prov: ServiceProvider) => {
    const nextVerified = !prov.is_verified;
    const updated: ServiceProvider = {
      ...prov,
      is_verified: nextVerified,
      verification_status: nextVerified ? "VERIFIED" : "PENDING",
    };
    globalStore.saveProvider(updated);
    setProviders([...globalStore.getProviders()]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
          Marketplace Providers &amp; Verification
        </h1>
        <p className="text-xs text-slate-500">
          Review provider verification submissions, manage marketplace categories, and inspect seeded listings.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {providers.map((p) => (
          <div
            key={p.id}
            className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={p.image_url}
                  alt={p.name}
                  className="w-14 h-14 rounded-2xl object-cover shrink-0"
                />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                    {p.category.replace(/_/g, " ")}
                  </span>
                  <h3 className="font-bold text-base text-slate-900">
                    {p.name}
                  </h3>
                  <div className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>{p.city}</span>
                  </div>
                </div>
              </div>

              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                  p.is_verified
                    ? "bg-teal-100 text-teal-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {p.verification_status}
              </span>
            </div>

            <p className="text-xs text-slate-600 line-clamp-2">{p.description}</p>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span className="font-semibold text-slate-700">
                Starts at {formatCurrency(p.starting_price_inr)} •{" "}
                {p.is_demo ? "Demo Seeded" : "Live"}
              </span>

              <button
                onClick={() => handleToggleVerify(p)}
                className={`px-3 py-1.5 rounded-xl font-semibold text-xs flex items-center gap-1 ${
                  p.is_verified
                    ? "border border-slate-300 text-slate-700 hover:bg-slate-50"
                    : "bg-teal-600 text-white hover:bg-teal-700"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{p.is_verified ? "Revoke Verification" : "Approve & Verify"}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

