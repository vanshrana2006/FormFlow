"use client";

import React from "react";
import { Loader2 } from "lucide-react";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "cobalt";
type ButtonSize = "xs" | "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-gradient-to-r from-[#7C3AED] via-[#6366F1] to-[#3B82F6] text-white shadow-[0_8px_24px_-6px_rgba(124,58,237,0.55)] hover:brightness-110 border border-white/15",
  secondary:
    "bg-white/[0.07] text-[#F8FAFC] hover:bg-white/[0.12] border border-white/[0.1]",
  outline:
    "bg-[#0D1020]/80 text-[#E2E8F0] border border-white/[0.12] shadow-2xs hover:bg-[#161B33] hover:border-[#8B5CF6]/45 hover:text-white",
  ghost:
    "bg-transparent text-[#94A3B8] hover:bg-white/[0.06] hover:text-[#F8FAFC] border border-transparent",
  danger:
    "bg-rose-600/90 text-white shadow-[0_6px_20px_-6px_rgba(225,29,72,0.55)] hover:bg-rose-500 border border-rose-400/25",
  cobalt:
    "bg-gradient-to-r from-[#6D28D9] to-[#2563EB] text-white shadow-[0_8px_24px_-6px_rgba(59,130,246,0.48)] hover:brightness-110 border border-white/15",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: "h-7 px-2.5 text-xs rounded-lg gap-1.5",
  sm: "h-8 px-3 text-xs rounded-xl gap-1.5",
  md: "h-9 px-3.5 text-[13px] rounded-xl gap-2",
  lg: "h-10 px-4.5 text-sm rounded-xl gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 disabled:pointer-events-none disabled:opacity-45 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : icon}
      {children}
    </button>
  );
}
