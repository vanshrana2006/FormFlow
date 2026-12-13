"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Settings2, X } from "lucide-react";
import type { FormDetail, FormSettingsConfig } from "@/types/form";

interface FormSettingsModalProps {
  open: boolean;
  form: FormDetail;
  onUpdateFields: (patch: {
    description?: string | null;
    thank_you_message?: string;
    settings?: FormSettingsConfig;
  }) => void;
  onClose: () => void;
}

export function FormSettingsModal({
  open,
  form,
  onUpdateFields,
  onClose,
}: FormSettingsModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const settings = form.settings || {
    show_progress_bar: true,
    show_question_numbers: true,
    redirect_url: null,
    collect_contact: true,
    consent_required: false,
  };

  const updateSetting = (patch: Partial<FormSettingsConfig>) => {
    onUpdateFields({
      settings: {
        ...settings,
        ...patch,
      },
    });
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="form-settings-title"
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
            className="relative z-10 max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-[6px] border border-white/[0.16] bg-[#0F0F13] p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings modal"
              className="absolute right-4 top-4 rounded-[3px] p-1 text-[#8E9099] transition hover:bg-white/[0.08] hover:text-[#F4F3EE]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/[0.12] bg-[#15151B] text-[#F4F3EE]">
                <Settings2 className="h-4 w-4" />
              </div>
              <div>
                <h2
                  id="form-settings-title"
                  className="font-display text-base font-semibold tracking-tight text-[#F4F3EE]"
                >
                  Form settings
                </h2>
                <p className="text-xs text-[#8E9099]">
                  Behavior, contacts sync, and completion experience
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="settings-form-description"
                  className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]"
                >
                  Form description
                </label>
                <textarea
                  id="settings-form-description"
                  rows={2}
                  value={form.description ?? ""}
                  onChange={(e) =>
                    onUpdateFields({ description: e.target.value || null })
                  }
                  placeholder="Optional intro shown at the top..."
                  className="w-full resize-none rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-thank-you"
                  className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]"
                >
                  Thank-you message
                </label>
                <textarea
                  id="settings-thank-you"
                  rows={2}
                  value={form.thank_you_message}
                  onChange={(e) =>
                    onUpdateFields({ thank_you_message: e.target.value })
                  }
                  className="w-full resize-none rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-redirect-url"
                  className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]"
                >
                  Redirect URL after submission (optional)
                </label>
                <input
                  id="settings-redirect-url"
                  type="url"
                  value={settings.redirect_url || ""}
                  onChange={(e) =>
                    updateSetting({
                      redirect_url: e.target.value.trim() || null,
                    })
                  }
                  placeholder="https://example.com/thank-you"
                  className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-1.5 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                />
              </div>

              <div className="space-y-3 border-t border-white/[0.08] pt-3">
                {[
                  {
                    key: "show_progress_bar" as const,
                    label: "Show progress bar",
                  },
                  {
                    key: "show_question_numbers" as const,
                    label: "Show question numbers",
                  },
                  {
                    key: "collect_contact" as const,
                    label: "Auto-sync email submissions to Contacts",
                  },
                  {
                    key: "consent_required" as const,
                    label: "Require Legal consent before creating Contact",
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between text-xs font-medium text-[#F4F3EE]"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(settings[item.key])}
                      onChange={(e) =>
                        updateSetting({ [item.key]: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#D4FF00]"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00]"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
