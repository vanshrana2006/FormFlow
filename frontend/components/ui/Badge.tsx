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
    wrap: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30",
    dot: "bg-emerald-400",
  },
  success: {
    wrap: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30",
    dot: "bg-emerald-400",
  },
  draft: {
    wrap: "bg-white/[0.06] text-[#CBD5E1] ring-1 ring-white/[0.12]",
    dot: "bg-[#94A3B8]",
  },
  neutral: {
    wrap: "bg-white/[0.06] text-[#CBD5E1] ring-1 ring-white/[0.12]",
    dot: "bg-[#94A3B8]",
  },
  warning: {
    wrap: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/30",
    dot: "bg-amber-400",
  },
  error: {
    wrap: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30",
    dot: "bg-rose-400",
  },
  info: {
    wrap: "bg-[#8B5CF6]/20 text-[#C4B5FD] ring-1 ring-[#8B5CF6]/35",
    dot: "bg-[#A78BFA]",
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
