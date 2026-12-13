"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

interface RenameFormModalProps {
  open: boolean;
  initialTitle: string;
  loading?: boolean;
  onSubmit: (title: string) => void;
  onClose: () => void;
}

export function RenameFormModal({
  open,
  initialTitle,
  loading = false,
  onSubmit,
  onClose,
}: RenameFormModalProps) {
  const [title, setTitle] = useState(initialTitle);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 40);
    }
  }, [open, initialTitle]);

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
    const cleaned = title.trim();
    if (!cleaned) return;
    onSubmit(cleaned);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rename-form-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={loading ? undefined : onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <motion.div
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

            <h2
              id="rename-form-title"
              className="font-display text-base font-semibold tracking-tight text-[#F4F3EE]"
            >
              Rename form
            </h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <input
                ref={inputRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={255}
                required
                className="w-full rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3.5 py-2 text-sm text-[#F4F3EE] outline-none transition focus:border-[#D4FF00]"
              />
              <div className="flex items-center justify-end gap-2.5">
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
                  disabled={loading || !title.trim()}
                  className="rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:opacity-50"
                >
                  {loading ? "Saving..." : "Save name"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
