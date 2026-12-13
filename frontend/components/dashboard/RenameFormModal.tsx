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
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 w-full max-w-md rounded-xl border border-[#E5E5E3] bg-white p-6 shadow-[0_16px_48px_rgba(0,0,0,0.12)]"
          >
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-md p-1 text-[#8C8C8C] transition hover:bg-[#F3F3F2] hover:text-[#191919]"
            >
              <X className="h-4 w-4" />
            </button>

            <h2
              id="rename-form-title"
              className="text-base font-semibold text-[#191919]"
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
                className="w-full rounded-lg border border-[#E5E5E3] bg-white px-3 py-2 text-sm text-[#191919] outline-none transition focus:border-[#191919]"
              />
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="rounded-lg border border-[#E5E5E3] bg-white px-4 py-2 text-sm font-medium text-[#191919] transition hover:bg-[#F3F3F2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !title.trim()}
                  className="rounded-lg bg-[#191919] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#333333] disabled:opacity-50"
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
