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
    "bg-[#171923] text-white shadow-[0_1px_2px_rgba(23,25,35,0.12)] hover:bg-[#272B3A] border border-transparent",
  secondary:
    "bg-[#F1F3F9] text-[#171923] hover:bg-[#E4E8F2] border border-transparent",
  outline:
    "bg-white text-[#171923] border border-[#E2E6F0] shadow-[0_1px_2px_rgba(23,25,35,0.03)] hover:bg-[#F8F9FC] hover:border-[#CBD2E1]",
  ghost:
    "bg-transparent text-[#747B8C] hover:bg-[#F1F3F9] hover:text-[#171923] border border-transparent",
  danger:
    "bg-rose-600 text-white shadow-2xs hover:bg-rose-700 border border-transparent",
  cobalt:
    "bg-[#4F46E5] text-white shadow-[0_2px_6px_rgba(79,70,229,0.28)] hover:bg-[#4338CA] border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: "h-7 px-2.5 text-xs rounded-lg gap-1.5",
  sm: "h-8 px-3 text-xs rounded-xl gap-1.5",
  md: "h-9 px-3.5 text-[13px] rounded-xl gap-2",
  lg: "h-10 px-4 text-sm rounded-xl gap-2",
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
      className={`inline-flex items-center justify-center font-medium transition active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/30 disabled:pointer-events-none disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : icon}
      {children}
    </button>
  );
}
