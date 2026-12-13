"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FormFlowMark } from "@/components/common/FormFlowLogo";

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
        className="pointer-events-none fixed left-0 top-0 z-[70] hidden -translate-x-1/2 -translate-y-1/2 border transition-[width,height,border-color,background-color] duration-150 md:block"
        style={{
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`,
          width: hoveringInteractive ? 36 : 22,
          height: hoveringInteractive ? 36 : 22,
          borderRadius: hoveringInteractive ? "4px" : "9999px",
          borderColor: hoveringInteractive
            ? "#D4FF00"
            : "rgba(244, 243, 238, 0.45)",
          backgroundColor: hoveringInteractive
            ? "rgba(212, 255, 0, 0.08)"
            : "transparent",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[71] hidden h-1.5 w-1.5 rounded-full bg-[#D4FF00] md:block"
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
    const t = setTimeout(() => setIntroDone(true), 420);
    return () => clearTimeout(t);
  }, [ready, reduced]);

  return (
    <div className="relative">
      <AnimatePresence>
        {!introDone && (
          <motion.div
            key="editorial-calibration"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }}
            className="pointer-events-none fixed inset-0 z-[65] flex flex-col justify-between bg-[#08080A] p-8"
          >
            <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#71717A]">
              <span>FF — 001 / 2026</span>
              <span>Calibration</span>
            </div>
            <div className="mx-auto flex flex-col items-center">
              <FormFlowMark size="md" surface="dark" className="mb-3" />
              <div className="h-px w-32 overflow-hidden bg-white/15">
                <motion.div
                  initial={{ x: "-100%" }}
                  animate={{ x: "0%" }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="h-full w-full bg-[#D4FF00]"
                />
              </div>
              <p className="font-display mt-4 text-sm font-medium tracking-tight text-[#F4F3EE]">
                FormFlow Architectural Studio
              </p>
            </div>
            <div className="flex items-center justify-between font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#71717A]">
              <span>WebGL + Shader Telemetry</span>
              <span className="text-[#D4FF00]">READY</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {children}
    </div>
  );
}
