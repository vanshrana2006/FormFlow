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
  strength = 0.22,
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
      ? "bg-[#F4F3EE] text-[#08080A] border border-[#F4F3EE] hover:bg-[#D4FF00] hover:border-[#D4FF00]"
      : variant === "glass"
        ? "bg-[#0F0F13] text-[#F4F3EE] border border-white/[0.24] hover:border-[#F4F3EE] hover:bg-[#17171D]"
        : "bg-transparent text-[#A1A1AA] border border-transparent hover:text-[#F4F3EE]";

  const content = (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: "spring", stiffness: 320, damping: 22, mass: 0.45 }}
      className="inline-block"
      data-magnetic="true"
    >
      <span
        className={`group relative inline-flex items-center justify-center gap-2.5 rounded-[4px] px-5 py-3 font-mono-tech text-xs font-semibold uppercase tracking-[0.1em] transition duration-150 active:scale-[0.985] ${visualClasses} ${className}`}
      >
        {children}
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
