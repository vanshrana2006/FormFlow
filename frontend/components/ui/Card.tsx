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
      className={`rounded-2xl border border-[#E2E6F0] bg-white shadow-[0_1px_2px_rgba(23,25,35,0.03)] ${
        interactive
          ? "transition duration-200 hover:-translate-y-0.5 hover:border-[#CBD2E1] hover:shadow-[0_12px_32px_-12px_rgba(23,25,35,0.12)]"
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
    <div className={`border-b border-[#F1F3F8] px-5 py-4 ${className}`}>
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
    <h2 className={`text-sm font-semibold tracking-tight text-[#171923] ${className}`}>
      {children}
    </h2>
  );
}
