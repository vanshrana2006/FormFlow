"use client";

import React from "react";

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
  tone?: "default" | "violet" | "blue" | "volt";
}

export function GlassPanel({
  glow = false,
  tone = "default",
  className = "",
  children,
  ...props
}: GlassPanelProps) {
  const borderClass =
    tone === "volt" || tone === "violet"
      ? "border-[#D4FF00]/45"
      : tone === "blue"
        ? "border-[#2B59FF]/50"
        : "border-white/[0.13]";

  return (
    <div
      className={`rounded-[6px] border bg-[#0F0F13] ${borderClass} ${
        glow ? "shadow-[0_24px_64px_-24px_rgba(0,0,0,0.85)]" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
