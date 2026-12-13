"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ExternalLink, RotateCcw, Star } from "lucide-react";

const STEPS = [
  {
    id: "goal",
    number: "01",
    code: "PROMPT // INTENT",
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
    code: "PROMPT // FIDELITY",
    prompt: "How important is spatial motion & polish to your brand?",
    type: "rating" as const,
  },
  {
    id: "note",
    number: "03",
    code: "PROMPT // SIGNAL",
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
    <div className="border border-[#111113] bg-white text-[#111113] shadow-[6px_6px_0px_#111113] sm:shadow-[12px_12px_0px_#111113]">
      {/* Instrument Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#111113]/15 px-4 py-3 sm:gap-3 sm:px-6 sm:py-4">
        <div className="flex items-center gap-2.5 font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#52525B]">
          <span className="inline-block h-2 w-2 bg-[#2B59FF]" />
          <span>Interactive Instrument Sandbox</span>
        </div>
        <div className="flex items-center gap-4 font-mono-tech text-[11px] uppercase tracking-[0.08em]">
          <span className="tabular-nums text-[#111113] font-semibold">
            {progress}% complete
          </span>
          <Link
            href="/form/custfeed"
            className="inline-flex items-center gap-1 font-semibold text-[#2B59FF] hover:underline"
          >
            <span>Open Live DB Survey</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Sharp Progress Rule */}
      <div className="h-1 w-full bg-[#E4E4E7]">
        <motion.div
          className="h-full bg-[#111113]"
          initial={false}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <div className="p-4 sm:p-10">
        <AnimatePresence mode="wait">
          {done ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="py-6"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center bg-[#111113] text-[#D4FF00]">
                <Check className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-5 text-2xl font-semibold tracking-tight text-[#111113]">
                Signal captured cleanly.
              </h3>
              <p className="mt-2 font-mono-tech text-xs text-[#52525B]">
                INTENT: <strong className="text-[#111113]">{choice}</strong> · FIDELITY:{" "}
                <strong className="text-[#111113]">{rating}/5</strong>
                {note ? ` · NOTE: “${note}”` : ""}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={resetDemo}
                  className="inline-flex items-center gap-2 rounded-[3px] border border-[#111113] bg-white px-4 py-2.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.08em] text-[#111113] transition hover:bg-[#F4F3EE]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Replay sandbox</span>
                </button>
                <Link
                  href="/form/custfeed"
                  className="inline-flex items-center gap-2 rounded-[3px] bg-[#111113] px-5 py-2.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.08em] text-[#D4FF00] transition hover:bg-[#2B59FF] hover:text-white"
                >
                  <span>Submit Real Response</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              <div className="flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.12em] text-[#2B59FF]">
                <span className="font-bold">{step.number}</span>
                <span>/</span>
                <span className="text-[#71717A]">{step.code}</span>
              </div>

              <h3 className="font-display text-2xl font-medium leading-tight tracking-tight text-[#111113] sm:text-3xl">
                {step.prompt}
              </h3>

              {step.type === "choice" && (
                <div className="grid gap-3 sm:grid-cols-3">
                  {step.options.map((opt) => {
                    const selected = choice === opt.label;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setChoice(opt.label)}
                        className={`flex items-start gap-3 rounded-[3px] border px-4 py-3.5 text-left text-sm transition ${
                          selected
                            ? "border-[#111113] bg-[#111113] text-white"
                            : "border-[#111113]/20 bg-[#F9F9F6] text-[#111113] hover:border-[#111113]"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border font-mono-tech text-[11px] font-bold ${
                            selected
                              ? "border-[#D4FF00] bg-[#D4FF00] text-[#111113]"
                              : "border-[#111113]/30 text-[#52525B]"
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className="font-medium leading-snug">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {step.type === "rating" && (
                <div className="flex flex-wrap items-center gap-2.5">
                  {[1, 2, 3, 4, 5].map((val) => {
                    const active = val <= rating;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setRating(val)}
                        aria-label={`Rate ${val} out of 5`}
                        className={`flex h-12 w-12 items-center justify-center rounded-[3px] border transition ${
                          active
                            ? "border-[#111113] bg-[#111113] text-[#D4FF00]"
                            : "border-[#111113]/20 bg-[#F9F9F6] text-[#71717A] hover:border-[#111113]"
                        }`}
                      >
                        <Star className={`h-4 w-4 ${active ? "fill-[#D4FF00]" : ""}`} />
                      </button>
                    );
                  })}
                  <span className="ml-2 font-mono-tech text-xs text-[#52525B]">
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
                  className="w-full border-b-2 border-[#111113]/25 bg-transparent py-3 text-base text-[#111113] outline-none transition placeholder:text-[#A1A1AA] focus:border-[#2B59FF]"
                />
              )}

              <div className="flex items-center justify-between border-t border-[#111113]/12 pt-5">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-[#71717A]">
                  Step {stepIndex + 1} of {STEPS.length}
                </span>

                <div className="flex items-center gap-2.5">
                  {stepIndex > 0 && (
                    <button
                      type="button"
                      onClick={() => setStepIndex((prev) => prev - 1)}
                      className="rounded-[3px] border border-[#111113]/25 px-4 py-2 font-mono-tech text-xs font-medium uppercase tracking-[0.08em] text-[#111113] transition hover:border-[#111113]"
                    >
                      Back
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 rounded-[3px] bg-[#111113] px-5 py-2.5 font-mono-tech text-xs font-semibold uppercase tracking-[0.08em] text-white transition hover:bg-[#2B59FF]"
                  >
                    <span>
                      {stepIndex === STEPS.length - 1 ? "Finish Demo" : "Continue"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
