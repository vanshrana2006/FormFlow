"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Layers } from "lucide-react";

export function CustomCursor() {
  const reduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [hoveringInteractive, setHoveringInteractive] = useState(false);

  useEffect(() => {
    if (reduced || typeof window === "undefined") return;
    const finePointer = window.matchMedia?.("(pointer: fine)").matches;
    if (!finePointer) return;
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest("a, button, [role='button'], [data-magnetic='true']")
      );
      setHoveringInteractive(interactive);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [reduced]);

  if (!enabled) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[70] hidden -translate-x-1/2 -translate-y-1/2 rounded-full border transition-[width,height,border-color,background-color] duration-150 md:block"
        style={{
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`,
          width: hoveringInteractive ? 42 : 26,
          height: hoveringInteractive ? 42 : 26,
          borderColor: hoveringInteractive
            ? "rgba(56, 189, 248, 0.75)"
            : "rgba(167, 139, 250, 0.45)",
          backgroundColor: hoveringInteractive
            ? "rgba(139, 92, 246, 0.1)"
            : "transparent",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[71] hidden h-1.5 w-1.5 rounded-full bg-[#38BDF8] shadow-[0_0_10px_#38BDF8] md:block"
        style={{
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`,
        }}
      />
    </>
  );
}

export function TransitionManager({
  ready = true,
  children,
}: {
  ready?: boolean;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const [introDone, setIntroDone] = useState(Boolean(reduced));

  useEffect(() => {
    if (reduced) {
      setIntroDone(true);
      return;
    }
    if (!ready) return;
    const t = setTimeout(() => setIntroDone(true), 450);
    return () => clearTimeout(t);
  }, [ready, reduced]);

  return (
    <div className="relative">
      <AnimatePresence>
        {!introDone && (
          <motion.div
            key="universe-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.45, ease: "easeOut" } }}
            className="pointer-events-none fixed inset-0 z-[65] flex flex-col items-center justify-center bg-[#05050A]"
          >
            <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[#8B5CF6]/40 bg-[#0D1020] shadow-[0_0_48px_rgba(124,58,237,0.5)]">
              <Layers className="h-6 w-6 animate-pulse text-[#C4B5FD]" />
            </div>
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#94A3B8]">
              Initializing FormFlow Universe
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      {children}
    </div>
  );
}
