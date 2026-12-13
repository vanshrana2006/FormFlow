"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, loading, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={loading ? undefined : onCancel}
            className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.14 }}
            className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[6px] border border-white/[0.16] bg-[#0F0F13] p-5 sm:p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              aria-label="Close dialog"
              className="absolute right-4 top-4 rounded-[3px] p-1 text-[#8E8E98] transition hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start gap-3.5">
              {destructive && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-[#FF3D00]/40 bg-[#FF3D00]/15 text-[#FF3D00]">
                  <AlertTriangle className="h-4 w-4" />
                </div>
              )}
              <div>
                <h3
                  id="confirm-dialog-title"
                  className="font-display text-base font-semibold text-[#F4F3EE]"
                >
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#A1A1AA]">
                  {description}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="rounded-[4px] border border-white/[0.14] bg-transparent px-4 py-2 text-xs font-medium text-[#F4F3EE] transition hover:border-white/[0.32] disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={`rounded-[4px] px-4 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                  destructive
                    ? "bg-[#FF3D00] text-white hover:bg-[#FF5722]"
                    : "bg-[#F4F3EE] text-[#08080A] hover:bg-[#D4FF00]"
                }`}
              >
                {loading ? "Working..." : confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
