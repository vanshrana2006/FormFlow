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
      className={`rounded-[6px] border border-white/[0.12] bg-[#0F0F13] ${
        interactive
          ? "transition duration-150 hover:border-white/[0.34] hover:bg-[#131319]"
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
    <div className={`border-b border-white/[0.1] px-5 py-4 ${className}`}>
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
    <h2 className={`font-display text-sm font-semibold tracking-tight text-[#F4F3EE] ${className}`}>
      {children}
    </h2>
  );
}
