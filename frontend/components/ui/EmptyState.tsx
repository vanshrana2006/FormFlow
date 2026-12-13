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
      className={`mx-auto flex max-w-lg flex-col items-center rounded-[6px] border border-dashed border-white/[0.18] bg-[#0F0F13] text-center ${
        compact ? "px-6 py-8" : "px-8 py-14"
      }`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-[4px] border border-white/[0.16] bg-[#15151B] text-[#D4FF00]">
        {icon}
      </div>
      <h2 className="font-display mt-4 text-lg font-semibold tracking-tight text-[#F4F3EE]">
        {title}
      </h2>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#8E8E98]">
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
