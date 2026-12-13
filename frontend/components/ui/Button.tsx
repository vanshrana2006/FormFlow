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
    "bg-[#F4F3EE] text-[#08080A] hover:bg-[#D4FF00] hover:text-[#08080A] border border-transparent font-semibold",
  secondary:
    "bg-[#15151B] text-[#F4F3EE] hover:bg-[#1E1E26] border border-white/[0.14]",
  outline:
    "bg-transparent text-[#F4F3EE] border border-white/[0.18] hover:border-white/[0.45] hover:bg-white/[0.04]",
  ghost:
    "bg-transparent text-[#A1A1AA] hover:bg-white/[0.06] hover:text-[#F4F3EE] border border-transparent",
  danger:
    "bg-[#FF3D00] text-white hover:bg-[#FF5722] border border-transparent",
  cobalt:
    "bg-[#2B59FF] text-white hover:bg-[#1E47E6] border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: "h-7 px-2.5 text-xs rounded-[4px] gap-1.5",
  sm: "h-8 px-3 text-xs rounded-[4px] gap-1.5",
  md: "h-9 px-3.5 text-[13px] rounded-[4px] gap-2",
  lg: "h-10 px-5 text-sm rounded-[4px] gap-2",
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
      className={`inline-flex items-center justify-center font-medium tracking-tight transition duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4FF00]/60 disabled:pointer-events-none disabled:opacity-45 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : icon}
      {children}
    </button>
  );
}
