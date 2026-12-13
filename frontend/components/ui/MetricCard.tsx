"use client";

import React from "react";

interface MetricCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  accent?: "neutral" | "emerald" | "cobalt" | "amber";
}

const ACCENT_TAG = {
  neutral: "text-[#A1A1AA] border-white/[0.12]",
  emerald: "text-[#00C47D] border-[#00C47D]/30 bg-[#00C47D]/10",
  cobalt: "text-[#6D8EFF] border-[#2B59FF]/35 bg-[#2B59FF]/12",
  amber: "text-[#D4FF00] border-[#D4FF00]/30 bg-[#D4FF00]/10",
};

export function MetricCard({
  label,
  value,
  hint,
  icon,
  accent = "neutral",
}: MetricCardProps) {
  return (
    <div className="border border-white/[0.12] bg-[#0F0F13] px-5 py-4 transition hover:border-white/[0.28]">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#8E8E98]">
          {label}
        </span>
        {icon && (
          <div
            className={`flex h-6 w-6 items-center justify-center rounded-[3px] border ${ACCENT_TAG[accent]}`}
          >
            {icon}
          </div>
        )}
      </div>
      <p className="font-display tabular-nums mt-3 text-3xl font-semibold tracking-tight text-[#F4F3EE]">
        {value}
      </p>
      {hint && <p className="mt-1.5 truncate text-[11px] text-[#71717A]">{hint}</p>}
    </div>
  );
}
