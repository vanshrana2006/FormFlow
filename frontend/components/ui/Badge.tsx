"use client";

import React from "react";

type BadgeTone =
  | "published"
  | "draft"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "neutral";

interface BadgeProps {
  tone?: BadgeTone;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

const TONE_MAP: Record<BadgeTone, { wrap: string; dot: string }> = {
  published: {
    wrap: "bg-emerald-50/90 text-emerald-700 ring-1 ring-emerald-200/70",
    dot: "bg-emerald-600",
  },
  success: {
    wrap: "bg-emerald-50/90 text-emerald-700 ring-1 ring-emerald-200/70",
    dot: "bg-emerald-600",
  },
  draft: {
    wrap: "bg-[#F1F3F9] text-[#5B6275] ring-1 ring-[#E2E6F0]",
    dot: "bg-[#747B8C]",
  },
  neutral: {
    wrap: "bg-[#F1F3F9] text-[#5B6275] ring-1 ring-[#E2E6F0]",
    dot: "bg-[#747B8C]",
  },
  warning: {
    wrap: "bg-amber-50/90 text-amber-700 ring-1 ring-amber-200/70",
    dot: "bg-amber-600",
  },
  error: {
    wrap: "bg-rose-50/90 text-rose-700 ring-1 ring-rose-200/70",
    dot: "bg-rose-600",
  },
  info: {
    wrap: "bg-indigo-50/90 text-[#4F46E5] ring-1 ring-indigo-200/70",
    dot: "bg-[#4F46E5]",
  },
};

export function Badge({
  tone = "neutral",
  dot = false,
  children,
  className = "",
}: BadgeProps) {
  const palette = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${palette.wrap} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${palette.dot}`} />}
      {children}
    </span>
  );
}
