"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  Calendar,
  FileText,
  LayoutDashboard,
  PawPrint,
  User,
} from "lucide-react";

export default function AccountSubNav({
  petsCount,
  recordsCount,
  activeRemindersCount,
  bookingsCount,
}: {
  petsCount?: number;
  recordsCount?: number;
  activeRemindersCount?: number;
  bookingsCount?: number;
}) {
  const pathname = usePathname();

  const tabs = [
    { href: "/account", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/account/timeline", label: "Health Timeline", icon: Activity },
    {
      href: "/account/pets",
      label: petsCount !== undefined ? `My Pets (${petsCount})` : "My Pets",
      icon: PawPrint,
    },
    {
      href: "/account/health",
      label:
        recordsCount !== undefined
          ? `Health Records (${recordsCount})`
          : "Health Records",
      icon: FileText,
    },
    {
      href: "/account/reminders",
      label:
        activeRemindersCount !== undefined
          ? `Reminders (${activeRemindersCount})`
          : "Reminders",
      icon: Bell,
    },
    {
      href: "/account/bookings",
      label:
        bookingsCount !== undefined ? `Bookings (${bookingsCount})` : "Bookings",
      icon: Calendar,
    },
    { href: "/account/profile", label: "Profile", icon: User },
  ];

  return (
    <nav
      aria-label="Pet Parent Hub navigation"
      className="flex overflow-x-auto border-b border-slate-200 gap-5 text-sm font-medium whitespace-nowrap"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.exact
          ? pathname === tab.href
          : pathname.startsWith(tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`pb-3 inline-flex items-center gap-1.5 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-t ${
              isActive
                ? "border-teal-600 text-teal-700 font-bold"
                : "border-transparent text-slate-600 hover:text-teal-700"
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

