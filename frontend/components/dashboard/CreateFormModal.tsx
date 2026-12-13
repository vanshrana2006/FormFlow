"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FilePlus2, X } from "lucide-react";

interface CreateFormModalProps {
  open: boolean;
  loading?: boolean;
  onSubmit: (title: string, description: string) => void;
  onClose: () => void;
}

export function CreateFormModal({
  open,
  loading = false,
  onSubmit,
  onClose,
}: CreateFormModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setTitle("");
      setDescription("");
      const timer = setTimeout(() => {
        if (
          dialogRef.current &&
          !dialogRef.current.contains(document.activeElement)
        ) {
          inputRef.current?.focus();
        }
      }, 20);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, loading, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(title.trim() || "Untitled form", description.trim());
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-form-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={loading ? undefined : onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 w-full max-w-md rounded-2xl border border-white/[0.14] bg-[#0D1020]/95 p-6 shadow-[0_24px_70px_-16px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-lg p-1 text-[#94A3B8] transition hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/20 text-[#C4B5FD]">
                <FilePlus2 className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="create-form-title"
                  className="text-base font-semibold text-[#F8FAFC]"
                >
                  Create a new form
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Start from scratch and add questions in the builder.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="new-form-name"
                  className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                >
                  Form name
                </label>
                <input
                  ref={inputRef}
                  id="new-form-name"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Customer Onboarding Survey"
                  maxLength={255}
                  className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-2 text-sm text-white outline-none transition placeholder:text-[#64748B] focus:border-[#8B5CF6]"
                />
              </div>

              <div>
                <label
                  htmlFor="new-form-desc"
                  className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                >
                  Description <span className="text-[#64748B]">(optional)</span>
                </label>
                <textarea
                  id="new-form-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Briefly describe what this form collects"
                  className="w-full resize-none rounded-xl border border-white/[0.12] bg-[#080A16] px-3.5 py-2 text-sm text-white outline-none transition placeholder:text-[#64748B] focus:border-[#8B5CF6]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="rounded-xl border border-white/[0.12] bg-white/[0.05] px-4 py-2 text-sm font-medium text-[#CBD5E1] transition hover:bg-white/[0.1] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-4 py-2 text-sm font-medium text-white shadow-[0_8px_20px_-6px_rgba(124,58,237,0.55)] transition hover:brightness-110 disabled:opacity-50"
                >
                  {loading ? "Creating..." : "Create form"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
