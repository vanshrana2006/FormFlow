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
            className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[6px] border border-white/[0.16] bg-[#0F0F13] p-5 sm:p-6 shadow-[0_24px_70px_-16px_rgba(0,0,0,0.95)]"
          >
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-[3px] p-1 text-[#8E9099] transition hover:bg-white/[0.08] hover:text-[#F4F3EE]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[4px] border border-[#D4FF00]/35 bg-[#D4FF00]/10 text-[#D4FF00]">
                <FilePlus2 className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="create-form-title"
                  className="font-display text-base font-semibold tracking-tight text-[#F4F3EE]"
                >
                  Create a new form
                </h2>
                <p className="text-xs text-[#8E9099]">
                  Start from scratch and add questions in the builder.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="new-form-name"
                  className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]"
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
                  className="w-full rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3.5 py-2 text-sm text-[#F4F3EE] outline-none transition placeholder:text-[#64656F] focus:border-[#D4FF00]"
                />
              </div>

              <div>
                <label
                  htmlFor="new-form-desc"
                  className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.14em] text-[#A4A6B0]"
                >
                  Description <span className="lowercase text-[#64656F]">(optional)</span>
                </label>
                <textarea
                  id="new-form-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Briefly describe what this form collects"
                  className="w-full resize-none rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3.5 py-2 text-sm text-[#F4F3EE] outline-none transition placeholder:text-[#64656F] focus:border-[#D4FF00]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="rounded-[4px] border border-white/[0.14] bg-[#15151B] px-4 py-2 text-xs font-medium text-[#CBD5E1] transition hover:border-white/30 hover:text-[#F4F3EE]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:opacity-50"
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
