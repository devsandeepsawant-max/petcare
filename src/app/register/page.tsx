"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore from "@/lib/data/store";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { UserRole } from "@/lib/types";
import {
  User,
  Mail,
  Phone,
  Lock,
  ArrowRight,
  Stethoscope,
  Store,
  MapPin,
  AlertCircle,
} from "lucide-react";

const SIGNUP_ROLES: {
  role: UserRole;
  title: string;
  desc: string;
  icon: typeof User;
}[] = [
  {
    role: "pet_parent",
    title: "Pet Parent",
    desc: "Manage pets, health records, reminders & bookings",
    icon: User,
  },
  {
    role: "veterinarian",
    title: "Veterinarian",
    desc: "Manage clinic consultations & verified health logs",
    icon: Stethoscope,
  },
  {
    role: "provider",
    title: "Service Provider",
    desc: "List grooming, boarding, walking or training",
    icon: Store,
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<UserRole>("pet_parent");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bangalore");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!fullName || !email || !phone || !password) {
      setError("Please fill in all required fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!agreed) {
      setError("Please agree to our privacy and care terms.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (isSupabaseConfigured && supabase) {
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone,
            city,
            role,
          },
        },
      });
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      router.push(
        role === "pet_parent"
          ? "/account/pets/new"
          : role === "veterinarian"
          ? "/vet"
          : "/provider"
      );
      router.refresh();
      return;
    }

    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          fullName,
          email,
          phone,
          city,
          password,
          role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      globalStore.setSession(data.user.role, data.user.id);
      router.push(data.redirectPath || "/account");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Registration failed.");
    }
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 lg:py-16 bg-slate-50 flex items-center justify-center">
        <div className="max-w-lg w-full mx-4 bg-white p-7 sm:p-8 rounded-3xl border border-slate-200 shadow-soft space-y-6">
          <div className="text-center space-y-1.5">
            <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center mx-auto">
              <User className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-serif font-bold text-slate-900">
              Create Your PetCare Account
            </h1>
            <p className="text-xs text-slate-500">
              Choose your role to get started in seconds (demo session persistence).
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            {/* Role Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Select Account Role *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SIGNUP_ROLES.map((item) => {
                  const Icon = item.icon;
                  const active = role === item.role;
                  return (
                    <button
                      key={item.role}
                      type="button"
                      onClick={() => setRole(item.role)}
                      className={`p-3 rounded-2xl border text-left transition-all space-y-1 ${
                        active
                          ? "border-teal-600 bg-teal-50 ring-1 ring-teal-600"
                          : "border-slate-200 bg-slate-50 hover:bg-slate-100"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 ${
                          active ? "text-teal-700" : "text-slate-500"
                        }`}
                      />
                      <div className="text-xs font-bold text-slate-900">
                        {item.title}
                      </div>
                      <div className="text-[10px] text-slate-500 leading-tight">
                        {item.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Full Name *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                    placeholder="Ananya Verma"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  City
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                    placeholder="Bangalore"
                  />
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Email Address *
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                    placeholder="ananya@example.com"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Phone Number *
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                    placeholder="+91 98765 43210"
                  />
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Password *
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                    placeholder="Min 6 characters"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Confirm Password *
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                    placeholder="Repeat password"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded text-teal-600 focus:ring-teal-600"
              />
              <span className="text-xs text-slate-600 leading-tight">
                I agree to PetCare Companion&apos;s privacy policy, health record
                guidelines, and booking terms.
              </span>
            </label>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-soft transition-colors flex items-center justify-center gap-2"
            >
              <span>
                Create{" "}
                {role === "pet_parent"
                  ? "Pet Parent"
                  : role === "veterinarian"
                  ? "Veterinarian"
                  : "Provider"}{" "}
                Account
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="text-center text-xs text-slate-600 pt-2 border-t border-slate-100">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-bold text-teal-700 hover:underline"
            >
              Sign in with demo credentials
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
