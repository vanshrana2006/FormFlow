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
  neutral: "bg-[#F1F3F9] text-[#5B6275]",
  emerald: "bg-emerald-50 text-emerald-700",
  cobalt: "bg-indigo-50 text-[#4F46E5]",
  amber: "bg-amber-50 text-amber-700",
};

export function MetricCard({
  label,
  value,
  hint,
  icon,
  accent = "neutral",
}: MetricCardProps) {
  return (
    <div className="rounded-2xl border border-[#E2E6F0] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(23,25,35,0.03)] transition hover:border-[#CBD2E1] hover:shadow-[0_6px_18px_-8px_rgba(23,25,35,0.08)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#747B8C]">{label}</span>
        {icon && (
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-lg ${ACCENT_BG[accent]}`}
          >
            {icon}
          </div>
        )}
      </div>
      <p className="tabular-nums mt-2 text-2xl font-semibold tracking-tight text-[#171923]">
        {value}
      </p>
      {hint && <p className="mt-1 truncate text-[11px] text-[#747B8C]">{hint}</p>}
    </div>
  );
}
