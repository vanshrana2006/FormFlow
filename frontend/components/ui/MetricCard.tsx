"use client";

import React from "react";

interface MetricCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  accent?: "neutral" | "emerald" | "cobalt" | "amber";
}

const ACCENT_BG = {
  neutral: "bg-white/[0.08] text-[#CBD5E1] ring-1 ring-white/10",
  emerald: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25",
  cobalt: "bg-[#8B5CF6]/20 text-[#C4B5FD] ring-1 ring-[#8B5CF6]/35",
  amber: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25",
};

export function MetricCard({
  label,
  value,
  hint,
  icon,
  accent = "neutral",
}: MetricCardProps) {
  return (
    <div className="group rounded-2xl border border-white/[0.1] bg-[#0D1020]/80 px-5 py-4 backdrop-blur-xl shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.06)] transition duration-200 hover:border-[#8B5CF6]/40 hover:bg-[#12162B]/90">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#94A3B8]">{label}</span>
        {icon && (
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${ACCENT_BG[accent]}`}
          >
            {icon}
          </div>
        )}
      </div>
      <p className="tabular-nums mt-2 text-2xl font-semibold tracking-tight text-[#F8FAFC]">
        {value}
      </p>
      {hint && <p className="mt-1 truncate text-[11px] text-[#94A3B8]">{hint}</p>}
    </div>
  );
}
