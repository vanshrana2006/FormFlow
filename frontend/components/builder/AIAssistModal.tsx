"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Info, Loader2, Sparkles, X } from "lucide-react";
import { extractErrorMessage } from "@/lib/api";
import { platformService } from "@/services/platformService";
import type { AIGenerateResponse, QuestionType } from "@/types/form";

interface AIAssistModalProps {
  open: boolean;
  onApplyDraft: (draft: {
    title: string;
    description: string | null;
    questions: Array<{
      title: string;
      description: string | null;
      type: QuestionType;
      required: boolean;
      options: string[];
    }>;
  }) => Promise<void>;
  onClose: () => void;
}

export function AIAssistModal({
  open,
  onApplyDraft,
  onClose,
}: AIAssistModalProps) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AIGenerateResponse | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading && !applying) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, loading, applying, onClose]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    try {
      setLoading(true);
      setError(null);
      const data = await platformService.aiAssist({
        prompt: prompt.trim(),
        mode: "generate_form",
      });
      setResult(data);
    } catch (err) {
      setError(extractErrorMessage(err, "Could not generate form suggestions"));
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    if (!result || !result.questions.length) return;
    try {
      setApplying(true);
      setError(null);
      await onApplyDraft({
        title: result.suggested_title || "Generated Form",
        description: result.suggested_description,
        questions: result.questions,
      });
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, "Could not create form from draft"));
    } finally {
      setApplying(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AI Form Assistant"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-[1px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            className="relative z-10 max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-[6px] border border-white/[0.16] bg-[#0F0F13] p-5 sm:p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI assistant"
              className="absolute right-4 top-4 rounded-[3px] p-1 text-[#8E9099] hover:bg-white/[0.08] hover:text-[#F4F3EE]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#D4FF00]/40 bg-[#D4FF00]/10 text-[#D4FF00]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight text-[#F4F3EE]">
                  Form Assistant
                </h2>
                <p className="text-xs text-[#8E9099]">
                  Generate structured form drafts using built-in templates (no API key needed)
                </p>
              </div>
            </div>

            <form onSubmit={handleGenerate} className="mt-4 space-y-3">
              <textarea
                rows={2}
                required
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the form you want (e.g. Customer NPS feedback survey, Job application, Event RSVP)..."
                className="w-full resize-none rounded-[4px] border border-white/[0.12] bg-[#08080A] p-3 text-sm text-[#F4F3EE] outline-none placeholder:text-[#64656F] focus:border-[#D4FF00]"
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Customer NPS feedback survey",
                  "Software engineer job application",
                  "Product workshop event RSVP",
                ].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setPrompt(sample)}
                    className="rounded-[3px] border border-white/[0.1] bg-[#08080A] px-2.5 py-1 text-[11px] text-[#CBD5E1] hover:border-[#D4FF00]/60 hover:text-[#D4FF00]"
                  >
                    {sample}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={loading || prompt.trim().length < 3}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                <span>{loading ? "Generating..." : "Generate draft"}</span>
              </button>
            </form>

            {error && (
              <p className="mt-3 text-xs font-medium text-[#FF6B47]">{error}</p>
            )}

            {result && (
              <div className="mt-5 space-y-3 border-t border-white/[0.1] pt-4">
                <div className="flex items-start gap-2 rounded-[4px] border border-white/[0.08] bg-[#08080A] p-3 text-xs text-[#CBD5E1]">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2B59FF]" />
                  <div>
                    <p>{result.message}</p>
                    {!result.external_llm_configured && (
                      <p className="mt-1 text-[11px] text-[#8E9099]">
                        External LLM provider: unconfigured (<code>AI_PROVIDER_API_KEY</code> not set).
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-[4px] border border-white/[0.1] bg-[#08080A] p-4">
                  <p className="font-display text-sm font-semibold text-[#F4F3EE]">
                    {result.suggested_title}
                  </p>
                  {result.suggested_description && (
                    <p className="mt-0.5 text-xs text-[#8E9099]">
                      {result.suggested_description}
                    </p>
                  )}
                  <ul className="mt-3 space-y-1.5">
                    {result.questions.map((q, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between text-xs text-[#F4F3EE]"
                      >
                        <span className="truncate">
                          {idx + 1}. {q.title}
                        </span>
                        <span className="font-mono-tech ml-2 shrink-0 rounded-[2px] border border-white/10 bg-[#15151B] px-1.5 py-0.5 text-[10px] font-medium text-[#CBD5E1]">
                          {q.type}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleApply}
                    disabled={applying}
                    className="rounded-[4px] bg-[#D4FF00] px-4 py-2 text-xs font-semibold text-[#08080A] hover:brightness-95 disabled:opacity-50"
                  >
                    {applying ? "Creating form..." : "Create form from draft"}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
