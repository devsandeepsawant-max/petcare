"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import globalStore, { DEMO_CREDENTIALS } from "@/lib/data/store";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  Lock,
  Mail,
  ArrowRight,
  User,
  Stethoscope,
  Store,
  Shield,
  KeyRound,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO_CREDENTIALS[0].email);
  const [password, setPassword] = useState(DEMO_CREDENTIALS[0].password);
  const [error, setError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [showForgot, setShowForgot] = useState(false);

  const signInWithSupabase = async (
    targetEmail: string,
    targetPassword: string
  ) => {
    const supabase = getSupabaseBrowserClient();
    if (!isSupabaseConfigured || !supabase) return false;

    let { data, error: authError } = await supabase.auth.signInWithPassword({
      email: targetEmail,
      password: targetPassword,
    });

    // If signing in with one of the 4 built-in Demo Credentials and the user
    // hasn't been created in Supabase Auth yet, provision it server-side and retry.
    const matchedDemo = DEMO_CREDENTIALS.find(
      (c) =>
        c.email.toLowerCase() === targetEmail.trim().toLowerCase() &&
        c.password === targetPassword
    );

    if (authError && matchedDemo) {
      const seedRes = await fetch("/api/auth/demo-seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: matchedDemo.email,
          password: matchedDemo.password,
        }),
      });
      if (seedRes.ok) {
        const retry = await supabase.auth.signInWithPassword({
          email: targetEmail,
          password: targetPassword,
        });
        data = retry.data;
        authError = retry.error;
      }
    }

    if (authError) {
      setError(authError.message);
      return true;
    }

    const role = (
      (data.user?.user_metadata?.role as string) ||
      matchedDemo?.role ||
      "pet_parent"
    ).toLowerCase();

    if (role === "admin") router.push("/admin");
    else if (role === "veterinarian") router.push("/vet");
    else if (role === "provider" || role === "groomer")
      router.push("/provider");
    else router.push("/account");
    router.refresh();
    return true;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const handledBySupabase = await signInWithSupabase(email, password);
    if (handledBySupabase) return;

    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to sign in.");
        return;
      }
      globalStore.setSession(data.user.role, data.user.id);
      router.push(data.redirectPath || "/account");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Unable to sign in.");
    }
  };

  const handleUseCredential = async (
    cred: (typeof DEMO_CREDENTIALS)[number],
    autoLogin = false
  ) => {
    setError("");
    setEmail(cred.email);
    setPassword(cred.password);
    if (autoLogin) {
      const handledBySupabase = await signInWithSupabase(
        cred.email,
        cred.password
      );
      if (handledBySupabase) return;

      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email: cred.email,
          password: cred.password,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        globalStore.setSession(cred.role, cred.userId);
        router.push(data.redirectPath || cred.redirectPath);
        router.refresh();
      } else {
        setError(data.error || "Unable to sign in.");
      }
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetMessage(
      `Demo mode: password reset instructions prepared for ${email || "your email"}. Use the dummy credentials below to sign in immediately.`
    );
    setShowForgot(false);
  };

  const roleIcons = {
    pet_parent: User,
    veterinarian: Stethoscope,
    provider: Store,
    admin: Shield,
    customer: User,
    groomer: Store,
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 py-10 lg:py-16 bg-slate-50 flex items-center justify-center">
        <div className="max-w-4xl w-full mx-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Login Form */}
          <div className="lg:col-span-6 bg-white p-7 sm:p-8 rounded-3xl border border-slate-200 shadow-soft space-y-6">
            <div className="space-y-1.5">
              <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-serif font-bold text-slate-900 pt-1">
                Sign In to PetCare Companion
              </h1>
              <p className="text-xs text-slate-500">
                Access your Pet Parent Hub, Vet/Provider Portal, or Admin Console.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {resetMessage && (
              <div className="p-3 rounded-xl bg-teal-50 text-teal-800 text-xs border border-teal-200 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{resetMessage}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                    placeholder="rohit@example.com"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgot(!showForgot)}
                    className="text-[11px] font-semibold text-teal-700 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-600 text-sm"
                    placeholder="••••••••"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-soft transition-colors flex items-center justify-center gap-2"
              >
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {showForgot && (
              <form
                onSubmit={handleForgotSubmit}
                className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-2.5 text-xs"
              >
                <div className="font-bold text-slate-900">
                  Reset Password (Demo Mode)
                </div>
                <p className="text-slate-600">
                  Enter your account email to simulate a password recovery request.
                </p>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                    placeholder="Email address"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-semibold"
                  >
                    Send Link
                  </button>
                </div>
              </form>
            )}

            <div className="text-center text-xs text-slate-600 pt-2 border-t border-slate-100">
              New to PetCare Companion?{" "}
              <Link
                href="/register"
                className="font-bold text-teal-700 hover:underline"
              >
                Create an account
              </Link>
            </div>
          </div>

          {/* Right: Role-Based Dummy Credentials */}
          <div className="lg:col-span-6 bg-white p-7 sm:p-8 rounded-3xl border border-slate-200 shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  Demo Credentials
                </span>
                <h2 className="text-lg font-serif font-bold text-slate-900 mt-2">
                  Role-Based Test Accounts
                </h2>
              </div>
              <KeyRound className="w-5 h-5 text-teal-600" />
            </div>

            <p className="text-xs text-slate-500">
              Click <strong>Fill</strong> to test typing/submitting the form, or{" "}
              <strong>1-Click Sign In</strong> to jump straight into that role&apos;s dashboard.
            </p>

            <div className="space-y-3">
              {DEMO_CREDENTIALS.map((cred) => {
                const Icon = roleIcons[cred.role];
                const isSelected = email === cred.email;
                return (
                  <div
                    key={cred.role}
                    className={`p-3.5 rounded-2xl border transition-all space-y-2 ${
                      isSelected
                        ? "border-teal-500 bg-teal-50/50"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0">
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {cred.label}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {cred.name}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleUseCredential(cred, false)}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
                        >
                          Fill
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUseCredential(cred, true)}
                          className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-[11px] font-semibold text-white"
                        >
                          1-Click Sign In
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-mono bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700">
                      <span className="truncate">
                        Email: <strong>{cred.email}</strong>
                      </span>
                      <span>
                        Pass: <strong>{cred.password}</strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
