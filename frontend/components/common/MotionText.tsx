"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface MotionTextProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
}

export function MotionText({
  children,
  delay = 0,
  className = "",
  as = "p",
}: MotionTextProps) {
  const reduced = useReducedMotion();
  const Tag = motion[as];

  if (reduced) {
    const PlainTag = as;
    return <PlainTag className={className}>{children}</PlainTag>;
  }

  return (
    <Tag
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </Tag>
  );
}
