"use client";

import React from "react";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({
  interactive = false,
  className = "",
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-white/[0.1] bg-[#0D1020]/80 backdrop-blur-xl shadow-[0_14px_38px_-14px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.06)] ${
        interactive
          ? "transition duration-200 hover:-translate-y-0.5 hover:border-[#8B5CF6]/45 hover:shadow-[0_20px_48px_-16px_rgba(124,58,237,0.3)]"
          : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`border-b border-white/[0.08] px-5 py-4 ${className}`}>
      {children}
    </div>
  );
}

export function CardTitle({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <h2 className={`text-sm font-semibold tracking-tight text-[#F8FAFC] ${className}`}>
      {children}
    </h2>
  );
}
