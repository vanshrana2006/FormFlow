"use client";

import React from "react";

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
  tone?: "default" | "violet" | "blue";
}

export function GlassPanel({
  glow = false,
  tone = "default",
  className = "",
  children,
  ...props
}: GlassPanelProps) {
  const borderClass =
    tone === "violet"
      ? "border-[#8B5CF6]/35"
      : tone === "blue"
        ? "border-[#38BDF8]/35"
        : "border-white/[0.12]";

  return (
    <div
      className={`glass-panel rounded-2xl border ${borderClass} ${
        glow ? "glass-panel-glow" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
