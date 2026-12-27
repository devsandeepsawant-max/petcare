"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Menu,
  X,
  Calendar,
  User,
  Shield,
  Stethoscope,
  Store,
  HeartPulse,
  Sparkles,
  ChevronDown,
  Activity,
  LogOut,
} from "lucide-react";
import globalStore from "@/lib/data/store";
import { UserRole } from "@/lib/types";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const fallbackSession = globalStore.getSession();
  const [activeRole, setActiveRole] = useState<UserRole>(fallbackSession.role);
  const [activeName, setActiveName] = useState<string>(
    fallbackSession.profile.full_name
  );

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated && data.user) {
          setActiveRole(data.user.role as UserRole);
          setActiveName(data.user.full_name || "User");
          globalStore.setSession(data.user.role as UserRole, data.user.id);
        }
      })
      .catch(() => {});
  }, [pathname]);

  const handleRoleSwitch = async (newRole: UserRole) => {
    setRoleMenuOpen(false);
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "demo-switch", role: newRole }),
    });
    const data = await res.json().catch(() => ({}));
    globalStore.setSession(newRole, data?.user?.id);
    setActiveRole(newRole);
    if (data?.user?.full_name) setActiveName(data.user.full_name);
    const target =
      data?.redirectPath ||
      (newRole === "admin"
        ? "/admin"
        : newRole === "veterinarian"
        ? "/vet"
        : newRole === "provider" || newRole === "groomer"
        ? "/provider"
        : "/account");
    router.push(target);
    router.refresh();
  };

  const handleLogout = async () => {
    const supabase = getSupabaseBrowserClient();
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    await fetch("/api/auth/session", { method: "DELETE" });
    setRoleMenuOpen(false);
    router.push("/login");
    router.refresh();
  };

  const session = { role: activeRole, profile: { full_name: activeName } };

  const navLinks = [
    { href: "/account/timeline", label: "Health Timeline" },
    { href: "/marketplace", label: "Marketplace" },
    { href: "/services", label: "Grooming" },
    { href: "/assistant", label: "AI Assistant" },
  ];

  const roleLabels: Record<UserRole, string> = {
    pet_parent: "Pet Parent",
    customer: "Pet Parent",
    veterinarian: "Veterinarian",
    provider: "Service Provider",
    groomer: "Service Provider",
    admin: "Admin",
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[60] focus:px-3 focus:py-1.5 focus:rounded-lg focus:bg-teal-700 focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>
      {/* Top operational banner */}
      <div className="bg-teal-900 text-teal-50 text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2">
        <span className="inline-block w-2 h-2 rounded-full bg-teal-300 animate-pulse"></span>
        <span>
          PetCare Companion • Digital Health Records, Smart Reminders & Verified Care
        </span>
        <span className="hidden sm:inline-block text-teal-400">|</span>
        <span className="hidden sm:inline-block bg-teal-800 text-teal-100 px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide">
          DEMO DATA ACTIVE
        </span>
      </div>

      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 py-3 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-2xl bg-teal-600 flex items-center justify-center text-white shadow-soft group-hover:scale-105 transition-transform">
            <HeartPulse className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold font-serif tracking-tight text-slate-900 flex items-center gap-1.5">
              PetCare
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 font-sans font-semibold">
                Companion
              </span>
            </span>
            <span className="block text-[11px] text-slate-500 font-medium">
              Health • Timeline • Care
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-7">
          {navLinks.map((link) => {
            const isActive = pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition-colors hover:text-teal-700 ${
                  isActive
                    ? "text-teal-700 font-semibold border-b-2 border-teal-600 pb-0.5"
                    : "text-slate-600"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right CTA and Quick Portal Switcher */}
        <div className="hidden md:flex items-center gap-2.5">
          {/* Role switcher for quick review of all 4 roles */}
          <div className="relative">
            <button
              onClick={() => setRoleMenuOpen(!roleMenuOpen)}
              aria-expanded={roleMenuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              title="Switch active role"
            >
              <Shield className="w-3.5 h-3.5 text-teal-600" />
              <span>
                Role: <strong>{roleLabels[session.role]}</strong>
              </span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {roleMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50 text-xs">
                <div className="px-3 py-1 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  Switch Active Role (Demo)
                </div>
                <button
                  onClick={() => handleRoleSwitch("pet_parent")}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-slate-50 ${
                    session.role === "pet_parent" || session.role === "customer"
                      ? "font-bold text-teal-800 bg-teal-50"
                      : "text-slate-700"
                  }`}
                >
                  <User className="w-3.5 h-3.5 text-teal-600" />
                  <span>Pet Parent (Rohit Verma)</span>
                </button>
                <button
                  onClick={() => handleRoleSwitch("veterinarian")}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-slate-50 ${
                    session.role === "veterinarian"
                      ? "font-bold text-teal-800 bg-teal-50"
                      : "text-slate-700"
                  }`}
                >
                  <Stethoscope className="w-3.5 h-3.5 text-sky-600" />
                  <span>Veterinarian (Dr. Meera)</span>
                </button>
                <button
                  onClick={() => handleRoleSwitch("provider")}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-slate-50 ${
                    session.role === "provider" || session.role === "groomer"
                      ? "font-bold text-teal-800 bg-teal-50"
                      : "text-slate-700"
                  }`}
                >
                  <Store className="w-3.5 h-3.5 text-teal-600" />
                  <span>Service Provider (Arjun)</span>
                </button>
                <button
                  onClick={() => handleRoleSwitch("admin")}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2 hover:bg-slate-50 ${
                    session.role === "admin"
                      ? "font-bold text-teal-800 bg-teal-50"
                      : "text-slate-700"
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 text-slate-700" />
                  <span>Platform Admin</span>
                </button>
                <div className="border-t border-slate-100 mt-1 pt-1">
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 flex items-center gap-2 text-rose-600 hover:bg-rose-50 font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {session.role === "admin" && (
            <Link
              href="/admin"
              className="text-xs font-semibold px-3 py-2 rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100 transition-colors flex items-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5" />
              Admin Portal
            </Link>
          )}

          {(session.role === "provider" ||
            session.role === "groomer" ||
            session.role === "veterinarian") && (
            <Link
              href="/provider"
              className="text-xs font-semibold px-3 py-2 rounded-lg bg-sky-50 text-sky-800 hover:bg-sky-100 transition-colors flex items-center gap-1.5"
            >
              <Store className="w-3.5 h-3.5" />
              Provider Hub
            </Link>
          )}

          {(session.role === "pet_parent" || session.role === "customer") && (
            <Link
              href="/account"
              className="text-xs font-semibold px-3 py-2 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors flex items-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5 text-teal-600" />
              Pet Hub
            </Link>
          )}

          <Link
            href="/login"
            className="text-xs font-semibold px-3 py-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Sign In
          </Link>

          <Link
            href="/booking"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs shadow-soft transition-all"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Book Care</span>
          </Link>
        </div>

        {/* Mobile menu trigger */}
        <div className="flex md:hidden items-center gap-2">
          <Link
            href="/account/timeline"
            className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-medium text-xs flex items-center gap-1"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Timeline</span>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Toggle Navigation"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3">
          <div className="grid grid-cols-2 gap-2 pb-2 border-b border-slate-200">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
              Switch Role for Testing
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <button
                onClick={() => handleRoleSwitch("pet_parent")}
                className={`py-1.5 px-2 rounded border text-center ${
                  session.role === "pet_parent" || session.role === "customer"
                    ? "bg-teal-600 text-white border-teal-600"
                    : "bg-slate-50"
                }`}
              >
                Pet Parent
              </button>
              <button
                onClick={() => handleRoleSwitch("veterinarian")}
                className={`py-1.5 px-2 rounded border text-center ${
                  session.role === "veterinarian"
                    ? "bg-teal-600 text-white border-teal-600"
                    : "bg-slate-50"
                }`}
              >
                Veterinarian
              </button>
              <button
                onClick={() => handleRoleSwitch("provider")}
                className={`py-1.5 px-2 rounded border text-center ${
                  session.role === "provider" || session.role === "groomer"
                    ? "bg-teal-600 text-white border-teal-600"
                    : "bg-slate-50"
                }`}
              >
                Provider
              </button>
              <button
                onClick={() => handleRoleSwitch("admin")}
                className={`py-1.5 px-2 rounded border text-center ${
                  session.role === "admin"
                    ? "bg-teal-600 text-white border-teal-600"
                    : "bg-slate-50"
                }`}
              >
                Admin
              </button>
            </div>

            <div className="pt-2 grid grid-cols-3 gap-2">
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-center text-xs font-semibold rounded-lg border border-teal-600 text-teal-700"
              >
                Pet Hub
              </Link>
              <Link
                href="/provider"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-center text-xs font-semibold rounded-lg bg-sky-600 text-white"
              >
                Provider
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-center text-xs font-semibold rounded-lg bg-slate-900 text-white"
              >
                Admin
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
