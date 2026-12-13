"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, ExternalLink, Globe, Lock, X } from "lucide-react";
import type { FormDetail } from "@/types/form";

interface ShareModalProps {
  open: boolean;
  form: FormDetail;
  publishing: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
  onClose: () => void;
}

export function ShareModal({
  open,
  form,
  publishing,
  onPublish,
  onUnpublish,
  onClose,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const isPublished = form.status === "published" && Boolean(form.share_id);
  const sharePath = form.share_id ? `/form/${form.share_id}` : "";
  const fullShareUrl =
    typeof window !== "undefined" && sharePath
      ? `${window.location.origin}${sharePath}`
      : sharePath;

  const handleCopy = async () => {
    if (!fullShareUrl) return;
    try {
      await navigator.clipboard.writeText(fullShareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-modal-title"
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
            transition={{ duration: 0.16 }}
            className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[6px] border border-white/[0.16] bg-[#0F0F13] p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close share modal"
              className="absolute right-4 top-4 rounded-[3px] p-1 text-[#8E9099] transition hover:bg-white/[0.08] hover:text-[#F4F3EE]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-[4px] border ${
                  isPublished
                    ? "border-[#00C47D]/40 bg-[#00C47D]/15 text-[#00C47D]"
                    : "border-white/[0.14] bg-[#15151B] text-[#CBD5E1]"
                }`}
              >
                {isPublished ? (
                  <Globe className="h-5 w-5" />
                ) : (
                  <Lock className="h-5 w-5" />
                )}
              </div>
              <div>
                <h2
                  id="share-modal-title"
                  className="font-display text-base font-semibold tracking-tight text-[#F4F3EE]"
                >
                  {isPublished ? "Your form is live" : "Publish your form"}
                </h2>
                <p className="text-xs text-[#8E9099]">
                  {isPublished
                    ? "Anyone with the link can submit responses without signing in."
                    : "Publish to generate a shareable public URL and collect responses."}
                </p>
              </div>
            </div>

            {isPublished ? (
              <div className="mt-5 space-y-4">
                <div>
                  <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                    Shareable public link
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={fullShareUrl}
                      aria-label="Public form URL"
                      className="min-w-0 flex-1 rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 font-mono text-xs font-medium text-[#F4F3EE] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-[4px] bg-[#F4F3EE] px-3 py-2 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00]"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.1] pt-4">
                  <button
                    type="button"
                    onClick={onUnpublish}
                    disabled={publishing}
                    className="rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition hover:border-white/30 hover:text-[#F4F3EE] disabled:opacity-50"
                  >
                    {publishing ? "Updating..." : "Unpublish"}
                  </button>

                  <Link
                    href={sharePath}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3.5 py-1.5 text-xs font-medium text-[#F4F3EE] transition hover:border-[#D4FF00]/60 hover:text-[#D4FF00]"
                  >
                    <span>Open live form</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {form.questions.length === 0 ? (
                  <p className="rounded-[4px] border border-amber-400/35 bg-amber-500/12 p-3 text-xs text-amber-200">
                    Add at least one question before publishing this form.
                  </p>
                ) : (
                  <p className="rounded-[4px] border border-white/[0.08] bg-[#08080A] p-3 text-xs text-[#CBD5E1]">
                    Ready to publish <strong>{form.title}</strong> with{" "}
                    {form.questions.length}{" "}
                    {form.questions.length === 1 ? "question" : "questions"}.
                  </p>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-[4px] border border-white/[0.14] bg-[#15151B] px-4 py-2 text-xs font-medium text-[#CBD5E1] transition hover:border-white/30 hover:text-[#F4F3EE]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={onPublish}
                    disabled={publishing || form.questions.length === 0}
                    className="rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:opacity-50"
                  >
                    {publishing ? "Publishing..." : "Publish form"}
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
