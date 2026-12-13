"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";

interface BaseProps {
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "glass";
  className?: string;
  strength?: number;
}

type MagneticButtonProps =
  | (BaseProps & {
      href: string;
      onClick?: never;
      type?: never;
    })
  | (BaseProps & {
      href?: undefined;
      onClick?: React.MouseEventHandler<HTMLButtonElement>;
      type?: "button" | "submit" | "reset";
    });

export function MagneticButton({
  children,
  variant = "primary",
  className = "",
  strength = 0.24,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    setOffset({ x: dx * strength, y: dy * strength });
  };

  const reset = () => setOffset({ x: 0, y: 0 });

  const visualClasses =
    variant === "primary"
      ? "bg-gradient-to-r from-[#7C3AED] via-[#6366F1] to-[#3B82F6] text-white border border-white/20 shadow-[0_12px_36px_-8px_rgba(124,58,237,0.65)] hover:shadow-[0_18px_46px_-8px_rgba(56,189,248,0.6)]"
      : variant === "glass"
        ? "bg-white/[0.06] text-[#F8FAFC] border border-white/[0.16] backdrop-blur-xl hover:bg-white/[0.12] hover:border-[#8B5CF6]/50"
        : "bg-transparent text-[#CBD5E1] border border-transparent hover:text-white hover:bg-white/[0.06]";

  const content = (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: "spring", stiffness: 280, damping: 20, mass: 0.5 }}
      className="inline-block"
      data-magnetic="true"
    >
      <span
        className={`group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full px-6 py-3 text-sm font-semibold tracking-tight transition duration-200 active:scale-[0.98] ${visualClasses} ${className}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition duration-700 group-hover:translate-x-full"
        />
        <span className="relative z-10 inline-flex items-center gap-2">
          {children}
        </span>
      </span>
    </motion.div>
  );

  if ("href" in rest && rest.href) {
    return (
      <Link href={rest.href} className="inline-block">
        {content}
      </Link>
    );
  }

  return (
    <button
      type={rest.type || "button"}
      onClick={rest.onClick}
      className="inline-block bg-transparent p-0"
    >
      {content}
    </button>
  );
}
