"use client";

import { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AccountSubNav from "@/components/layout/AccountSubNav";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import globalStore from "@/lib/data/store";
import { Save, User, CheckCircle2 } from "lucide-react";

export default function ProfilePage() {
  const session = globalStore.getSession();
  const customer =
    globalStore.getCustomerByUserId(session.userId) ||
    globalStore.getCustomers()[0];

  const [fullName, setFullName] = useState(customer.full_name);
  const [phone, setPhone] = useState(customer.phone);
  const [address, setAddress] = useState(customer.address || "");
  const [emergency, setEmergency] = useState(customer.emergency_contact || "");
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    customer.full_name = fullName;
    customer.phone = phone;
    customer.address = address;
    customer.emergency_contact = emergency;
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <>
      <Navbar />

      <main id="main-content" className="flex-1 py-10 bg-slate-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <PageHeader
            backHref="/account"
            title="Pet Parent Profile & Emergency Contact"
            subtitle="Used for appointment confirmations, caregiver sharing, and urgent studio updates."
            icon={User}
          />

          <AccountSubNav />

          <Card className="p-6 sm:p-8 max-w-2xl">
            {saved && (
              <div
                role="status"
                className="mb-4 p-3 rounded-xl bg-teal-50 text-teal-800 text-xs border border-teal-200 flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Profile updated successfully.</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="parent-name" className="text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <input
                  id="parent-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="parent-email" className="text-xs font-semibold text-slate-700">
                  Email Address (Read-only)
                </label>
                <input
                  id="parent-email"
                  type="email"
                  disabled
                  value={customer.email}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-500 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="parent-phone" className="text-xs font-semibold text-slate-700">
                  Primary Mobile Phone
                </label>
                <input
                  id="parent-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="parent-address" className="text-xs font-semibold text-slate-700">
                  Home Address
                </label>
                <textarea
                  id="parent-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  placeholder="e.g. Apt 4B, Palm Meadows, Bangalore"
                ></textarea>
              </div>

              <div className="space-y-1">
                <label htmlFor="parent-emergency" className="text-xs font-semibold text-slate-700">
                  Emergency Alternate Contact
                </label>
                <input
                  id="parent-emergency"
                  type="text"
                  value={emergency}
                  onChange={(e) => setEmergency(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                  placeholder="e.g. +91 98765 11112 (Partner / Family)"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <Button type="submit">
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </main>

      <Footer />
    </>
  );
}
