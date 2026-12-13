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
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </Tag>
  );
}
