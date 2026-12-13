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
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#E5E5E3] bg-white p-6 shadow-[0_20px_50px_rgba(0,0,0,0.14)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close share modal"
              className="absolute right-4 top-4 rounded-lg p-1 text-[#8C8C8C] transition hover:bg-[#F3F3F2] hover:text-[#191919]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full ${
                  isPublished
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-[#F3F3F2] text-[#5E5E5E]"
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
                  className="text-base font-semibold text-[#191919]"
                >
                  {isPublished ? "Your form is live" : "Publish your form"}
                </h2>
                <p className="text-xs text-[#737373]">
                  {isPublished
                    ? "Anyone with the link can submit responses without signing in."
                    : "Publish to generate a shareable public URL and collect responses."}
                </p>
              </div>
            </div>

            {isPublished ? (
              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#5E5E5E]">
                    Shareable public link
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={fullShareUrl}
                      aria-label="Public form URL"
                      className="min-w-0 flex-1 rounded-lg border border-[#E5E5E3] bg-[#FAFAFA] px-3 py-2 text-xs font-medium text-[#191919] outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#191919] px-3 py-2 text-xs font-medium text-white transition hover:bg-[#2E2E2E]"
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

                <div className="flex items-center justify-between border-t border-[#E5E5E3] pt-4">
                  <button
                    type="button"
                    onClick={onUnpublish}
                    disabled={publishing}
                    className="rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#5E5E5E] transition hover:bg-[#F3F3F2] hover:text-[#191919] disabled:opacity-50"
                  >
                    {publishing ? "Updating..." : "Unpublish"}
                  </button>

                  <Link
                    href={sharePath}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3.5 py-1.5 text-xs font-medium text-[#191919] transition hover:bg-[#F3F3F2]"
                  >
                    <span>Open live form</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {form.questions.length === 0 ? (
                  <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                    Add at least one question before publishing this form.
                  </p>
                ) : (
                  <p className="rounded-lg bg-[#F7F7F6] p-3 text-xs text-[#5E5E5E]">
                    Ready to publish <strong>{form.title}</strong> with{" "}
                    {form.questions.length}{" "}
                    {form.questions.length === 1 ? "question" : "questions"}.
                  </p>
                )}

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border border-[#E5E5E3] bg-white px-4 py-2 text-sm font-medium text-[#191919] transition hover:bg-[#F3F3F2]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={onPublish}
                    disabled={publishing || form.questions.length === 0}
                    className="rounded-lg bg-[#191919] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#2E2E2E] disabled:opacity-50"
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
