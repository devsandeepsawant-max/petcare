import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "teal"
  | "sky"
  | "amber"
  | "rose"
  | "slate"
  | "emerald";

const badgeStyles: Record<BadgeVariant, string> = {
  teal: "bg-teal-100 text-teal-800 border-teal-200",
  sky: "bg-sky-100 text-sky-800 border-sky-200",
  amber: "bg-amber-100 text-amber-800 border-amber-200",
  rose: "bg-rose-100 text-rose-800 border-rose-200",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
  emerald: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export function Badge({
  variant = "slate",
  className,
  children,
}: {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border",
        badgeStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

