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
    wrap: "bg-[#00C47D]/12 text-[#00C47D] border border-[#00C47D]/35",
    dot: "bg-[#00C47D]",
  },
  success: {
    wrap: "bg-[#00C47D]/12 text-[#00C47D] border border-[#00C47D]/35",
    dot: "bg-[#00C47D]",
  },
  draft: {
    wrap: "bg-white/[0.04] text-[#A1A1AA] border border-white/[0.14]",
    dot: "bg-[#71717A]",
  },
  neutral: {
    wrap: "bg-white/[0.04] text-[#A1A1AA] border border-white/[0.14]",
    dot: "bg-[#71717A]",
  },
  warning: {
    wrap: "bg-[#D4FF00]/12 text-[#D4FF00] border border-[#D4FF00]/35",
    dot: "bg-[#D4FF00]",
  },
  error: {
    wrap: "bg-[#FF3D00]/15 text-[#FF7A52] border border-[#FF3D00]/35",
    dot: "bg-[#FF3D00]",
  },
  info: {
    wrap: "bg-[#2B59FF]/15 text-[#8BA8FF] border border-[#2B59FF]/35",
    dot: "bg-[#2B59FF]",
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
      className={`font-mono-tech inline-flex items-center gap-1.5 rounded-[3px] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.06em] ${palette.wrap} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${palette.dot}`} />}
      {children}
    </span>
  );
}
