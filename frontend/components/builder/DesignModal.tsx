"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Palette, X } from "lucide-react";
import type { ThemeConfig } from "@/types/form";

interface DesignModalProps {
  open: boolean;
  theme: ThemeConfig;
  onChangeTheme: (theme: ThemeConfig) => void;
  onClose: () => void;
}

const BG_PRESETS = [
  { label: "Crisp White", value: "#FFFFFF", text: "#191919" },
  { label: "Warm Stone", value: "#FAF8F5", text: "#191919" },
  { label: "Soft Mist", value: "#F3F5F8", text: "#191919" },
  { label: "Mint Tint", value: "#F2F8F5", text: "#191919" },
  { label: "Charcoal", value: "#18181B", text: "#F5F5F5" },
  { label: "Midnight", value: "#0F172A", text: "#F8FAFC" },
];

const ACCENT_PRESETS = [
  { label: "Ink Black", value: "#191919" },
  { label: "Cobalt", value: "#0445AF" },
  { label: "Emerald", value: "#059669" },
  { label: "Violet", value: "#6D28D9" },
  { label: "Rose", value: "#E11D48" },
  { label: "Amber", value: "#D97706" },
];

const FONT_OPTIONS = ["Inter", "Plus Jakarta Sans", "Lora", "JetBrains Mono"];

export function DesignModal({
  open,
  theme,
  onChangeTheme,
  onClose,
}: DesignModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="design-modal-title"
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
            className="relative z-10 max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-[6px] border border-white/[0.16] bg-[#0F0F13] p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close design modal"
              className="absolute right-4 top-4 rounded-[3px] p-1 text-[#8E9099] transition hover:bg-white/[0.08] hover:text-[#F4F3EE]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/[0.12] bg-[#15151B] text-[#F4F3EE]">
                <Palette className="h-4 w-4" />
              </div>
              <div>
                <h2
                  id="design-modal-title"
                  className="font-display text-base font-semibold tracking-tight text-[#F4F3EE]"
                >
                  Design &amp; Customization
                </h2>
                <p className="text-xs text-[#8E9099]">
                  Colors, typography, layout alignment, and brand identity
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-5">
              {/* Background Color */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-medium text-[#CBD5E1]">
                    Background color
                  </label>
                  <span className="font-mono text-xs text-[#94A3B8]">
                    {theme.background_color}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {BG_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      title={preset.label}
                      aria-label={`Background ${preset.label}`}
                      onClick={() =>
                        onChangeTheme({
                          ...theme,
                          background_color: preset.value,
                          text_color: preset.text,
                        })
                      }
                      style={{ backgroundColor: preset.value }}
                      className={`h-8 w-8 rounded-full border transition ${
                        theme.background_color.toUpperCase() ===
                        preset.value.toUpperCase()
                          ? "ring-2 ring-[#191919] ring-offset-2"
                          : "border-white/[0.18]"
                      }`}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Custom background color"
                    value={theme.background_color}
                    onChange={(e) =>
                      onChangeTheme({
                        ...theme,
                        background_color: e.target.value,
                      })
                    }
                    className="h-8 w-8 cursor-pointer rounded-full border border-white/[0.1] bg-transparent p-0"
                  />
                </div>
              </div>

              {/* Accent / Button Color + Text Color */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-medium text-[#CBD5E1]">
                      Button &amp; accent
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {ACCENT_PRESETS.map((preset) => (
                      <button
                        key={preset.value}
                        type="button"
                        title={preset.label}
                        onClick={() =>
                          onChangeTheme({ ...theme, accent_color: preset.value })
                        }
                        style={{ backgroundColor: preset.value }}
                        className={`h-7 w-7 rounded-full border transition ${
                          theme.accent_color.toUpperCase() ===
                          preset.value.toUpperCase()
                            ? "ring-2 ring-[#191919] ring-offset-2"
                            : "border-transparent"
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Custom accent color"
                      value={theme.accent_color}
                      onChange={(e) =>
                        onChangeTheme({ ...theme, accent_color: e.target.value })
                      }
                      className="h-7 w-7 cursor-pointer rounded-full border border-white/[0.1]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-[#CBD5E1]">
                    Text color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Text color"
                      value={theme.text_color || "#191919"}
                      onChange={(e) =>
                        onChangeTheme({ ...theme, text_color: e.target.value })
                      }
                      className="h-8 w-8 cursor-pointer rounded border border-white/[0.1]"
                    />
                    <span className="font-mono text-xs text-[#CBD5E1]">
                      {theme.text_color || "#191919"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Font + Font Size */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="design-font-select"
                    className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                  >
                    Typography
                  </label>
                  <select
                    id="design-font-select"
                    value={theme.font_family}
                    onChange={(e) =>
                      onChangeTheme({ ...theme, font_family: e.target.value })
                    }
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE]"
                  >
                    {FONT_OPTIONS.map((font) => (
                      <option key={font} value={font}>
                        {font}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="design-font-size"
                    className="mb-1.5 block text-xs font-medium text-[#CBD5E1]"
                  >
                    Question font size
                  </label>
                  <select
                    id="design-font-size"
                    value={theme.font_size || "md"}
                    onChange={(e) =>
                      onChangeTheme({ ...theme, font_size: e.target.value })
                    }
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE]"
                  >
                    <option value="sm">Compact</option>
                    <option value="md">Standard</option>
                    <option value="lg">Large</option>
                  </select>
                </div>
              </div>

              {/* Alignment + Form Width + Button Style */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                    Alignment
                  </label>
                  <select
                    value={theme.alignment || "left"}
                    onChange={(e) =>
                      onChangeTheme({ ...theme, alignment: e.target.value })
                    }
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-2 text-xs text-[#F4F3EE]"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                    Width
                  </label>
                  <select
                    value={theme.form_width || "medium"}
                    onChange={(e) =>
                      onChangeTheme({ ...theme, form_width: e.target.value })
                    }
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-2 text-xs text-[#F4F3EE]"
                  >
                    <option value="narrow">Narrow</option>
                    <option value="medium">Medium</option>
                    <option value="wide">Wide</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                    Buttons
                  </label>
                  <select
                    value={theme.button_style || "rounded"}
                    onChange={(e) =>
                      onChangeTheme({ ...theme, button_style: e.target.value })
                    }
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-2 text-xs text-[#F4F3EE]"
                  >
                    <option value="rounded">Rounded</option>
                    <option value="pill">Pill</option>
                    <option value="square">Square</option>
                  </select>
                </div>
              </div>

              {/* Button Text + Brand Logo URL */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="design-button-text"
                    className="mb-1 block text-xs font-medium text-[#CBD5E1]"
                  >
                    Button label
                  </label>
                  <input
                    id="design-button-text"
                    type="text"
                    maxLength={40}
                    value={theme.button_text ?? "Continue"}
                    onChange={(e) =>
                      onChangeTheme({ ...theme, button_text: e.target.value })
                    }
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="design-logo-url"
                    className="mb-1 block text-xs font-medium text-[#CBD5E1]"
                  >
                    Brand logo URL (optional)
                  </label>
                  <input
                    id="design-logo-url"
                    type="url"
                    value={theme.logo_url ?? ""}
                    onChange={(e) =>
                      onChangeTheme({
                        ...theme,
                        logo_url: e.target.value.trim() || null,
                      })
                    }
                    placeholder="https://.../logo.png"
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="design-bg-image-url"
                  className="mb-1 block text-xs font-medium text-[#CBD5E1]"
                >
                  Background image URL (optional)
                </label>
                <input
                  id="design-bg-image-url"
                  type="url"
                  value={theme.background_image_url ?? ""}
                  onChange={(e) =>
                    onChangeTheme({
                      ...theme,
                      background_image_url: e.target.value.trim() || null,
                    })
                  }
                  placeholder="https://.../backdrop.jpg"
                  className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE]"
                />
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
