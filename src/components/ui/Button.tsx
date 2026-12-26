import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-teal-600 hover:bg-teal-700 text-white shadow-soft focus-visible:ring-teal-600",
  secondary:
    "bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 focus-visible:ring-sky-600",
  outline:
    "bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 focus-visible:ring-teal-600",
  ghost:
    "bg-transparent hover:bg-slate-100 text-slate-700 focus-visible:ring-teal-600",
  danger:
    "bg-rose-600 hover:bg-rose-700 text-white shadow-soft focus-visible:ring-rose-600",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "px-3 py-1.5 text-xs rounded-xl",
  md: "px-5 py-2.5 text-xs rounded-xl",
  lg: "px-6 py-3 text-sm rounded-xl",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";

