"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ExternalLink, RotateCcw, Sparkles, Star } from "lucide-react";
import { GlassPanel } from "@/components/common/GlassPanel";

const STEPS = [
  {
    id: "goal",
    number: "01",
    prompt: "What are you building first with FormFlow?",
    type: "choice" as const,
    options: [
      { key: "A", label: "Customer discovery & NPS pulse" },
      { key: "B", label: "Product onboarding & lead intake" },
      { key: "C", label: "Interactive launch waitlist" },
    ],
  },
  {
    id: "rating",
    number: "02",
    prompt: "How important is spatial motion & polish to your brand?",
    type: "rating" as const,
  },
  {
    id: "note",
    number: "03",
    prompt: "Leave a short signal — watch validation & progress react live.",
    type: "text" as const,
  },
];

export function InteractiveFormDemo() {
  const [stepIndex, setStepIndex] = useState(0);
  const [choice, setChoice] = useState("Customer discovery & NPS pulse");
  const [rating, setRating] = useState(5);
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);

  const step = STEPS[stepIndex];
  const progress = done ? 100 : Math.round(((stepIndex + 1) / STEPS.length) * 100);

  const handleNext = () => {
    if (stepIndex < STEPS.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      setDone(true);
    }
  };

  const resetDemo = () => {
    setDone(false);
    setStepIndex(0);
    setNote("");
  };

  return (
    <GlassPanel glow tone="violet" className="overflow-hidden p-6 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]" />
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#CBD5E1]">
            Interactive Sandbox Preview
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#94A3B8]">
          <span className="tabular-nums">{progress}% complete</span>
          <Link
            href="/form/custfeed"
            className="inline-flex items-center gap-1 font-medium text-[#38BDF8] transition hover:text-[#7DD3FC]"
          >
            <span>Open Live DB Survey</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Animated Progress Track */}
      <div className="mb-7 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#6366F1] to-[#38BDF8]"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        />
      </div>

      <AnimatePresence mode="wait">
        {done ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="py-6 text-center"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 shadow-[0_0_28px_rgba(16,185,129,0.3)]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-xl font-semibold text-white">
              Signal captured cleanly.
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">
              Selected: <span className="text-[#E2E8F0]">{choice}</span> • Rating:{" "}
              <span className="text-[#C4B5FD]">{rating}/5</span>
              {note ? ` • “${note}”` : ""}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetDemo}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/[0.12]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay sandbox</span>
              </button>
              <Link
                href="/form/custfeed"
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_24px_-6px_rgba(124,58,237,0.5)] transition hover:brightness-110"
              >
                <span>Submit Real Response</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.24 }}
            className="space-y-5"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[#A78BFA]">
              <span>{step.number}</span>
              <ArrowRight className="h-3.5 w-3.5" />
              <span className="uppercase tracking-[0.14em] text-[#94A3B8]">
                Live Flow
              </span>
            </div>

            <h3 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              {step.prompt}
            </h3>

            {step.type === "choice" && (
              <div className="grid gap-2.5 sm:grid-cols-3">
                {step.options.map((opt) => {
                  const selected = choice === opt.label;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setChoice(opt.label)}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                        selected
                          ? "border-[#8B5CF6] bg-[#8B5CF6]/20 text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.55)]"
                          : "border-white/[0.1] bg-white/[0.03] text-[#CBD5E1] hover:border-white/25 hover:bg-white/[0.06]"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${
                          selected
                            ? "border-[#C4B5FD] bg-[#8B5CF6] text-white"
                            : "border-white/20 text-[#94A3B8]"
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span className="leading-snug">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {step.type === "rating" && (
              <div className="flex flex-wrap items-center gap-3">
                {[1, 2, 3, 4, 5].map((val) => {
                  const active = val <= rating;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRating(val)}
                      aria-label={`Rate ${val} out of 5`}
                      className={`flex h-12 w-12 items-center justify-center rounded-xl border transition ${
                        active
                          ? "border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8] shadow-[0_0_18px_-4px_rgba(56,189,248,0.5)]"
                          : "border-white/12 bg-white/[0.03] text-[#64748B] hover:border-white/25"
                      }`}
                    >
                      <Star className={`h-5 w-5 ${active ? "fill-[#38BDF8]" : ""}`} />
                    </button>
                  );
                })}
                <span className="ml-1 text-xs font-medium text-[#94A3B8]">
                  {rating} / 5 selected
                </span>
              </div>
            )}

            {step.type === "text" && (
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleNext();
                  }
                }}
                placeholder="Type anything or leave blank and press Continue..."
                className="w-full rounded-xl border border-white/[0.14] bg-[#070812]/90 px-4 py-3 text-sm text-white outline-none transition placeholder:text-[#64748B] focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/25"
              />
            )}

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                <span>Step {stepIndex + 1} of {STEPS.length}</span>
              </div>

              <div className="flex items-center gap-2">
                {stepIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => setStepIndex((prev) => prev - 1)}
                    className="rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#CBD5E1] transition hover:bg-white/[0.1]"
                  >
                    Back
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-5 py-2 text-xs font-semibold text-white shadow-[0_8px_22px_-6px_rgba(124,58,237,0.55)] transition hover:brightness-110"
                >
                  <span>{stepIndex === STEPS.length - 1 ? "Finish Demo" : "Continue"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassPanel>
  );
}
