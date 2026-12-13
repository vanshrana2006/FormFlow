"use client";

import React from "react";

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  primaryAction,
  secondaryAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-dashed border-white/[0.16] bg-[#0D1020]/70 text-center backdrop-blur-xl shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)] ${
        compact ? "px-6 py-8" : "px-8 py-14"
      }`}
    >
      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[#8B5CF6]/30 bg-gradient-to-br from-[#8B5CF6]/20 to-[#38BDF8]/15 text-[#C4B5FD] shadow-[0_0_28px_-6px_rgba(139,92,246,0.45)]">
        {icon}
      </div>
      <h2 className="mt-4 text-base font-semibold tracking-tight text-[#F8FAFC]">
        {title}
      </h2>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#94A3B8]">
        {description}
      </p>
      {(primaryAction || secondaryAction) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {primaryAction}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
