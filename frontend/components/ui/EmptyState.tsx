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
      className={`mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-dashed border-[#CBD2E1] bg-white/90 text-center shadow-[0_1px_2px_rgba(23,25,35,0.02)] backdrop-blur-xs ${
        compact ? "px-6 py-8" : "px-8 py-14"
      }`}
    >
      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[#E2E6F0] bg-gradient-to-br from-[#F8F9FC] to-[#EEF2FF] text-[#4F46E5] shadow-2xs">
        {icon}
      </div>
      <h2 className="mt-4 text-base font-semibold tracking-tight text-[#171923]">
        {title}
      </h2>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#747B8C]">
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
