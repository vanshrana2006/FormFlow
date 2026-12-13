"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { QuestionTypeIcon } from "@/components/common/QuestionTypeBadge";
import { QUESTION_CATEGORIES, QUESTION_TYPES } from "@/lib/questionTypes";
import type { QuestionType } from "@/types/form";

interface AddContentModalProps {
  open: boolean;
  onSelectType: (type: QuestionType) => void;
  onClose: () => void;
}

export function AddContentModal({
  open,
  onSelectType,
  onClose,
}: AddContentModalProps) {
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      const t = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  const filteredByCategory = useMemo(() => {
    const q = query.trim().toLowerCase();
    return QUESTION_CATEGORIES.map((category) => {
      const items = QUESTION_TYPES.filter((item) => {
        if (item.category !== category) return false;
        if (!q) return true;
        return (
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      });
      return { category, items };
    }).filter((group) => group.items.length > 0);
  }, [query]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 sm:pt-20"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-content-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-[1px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0D1020] shadow-[0_24px_64px_rgba(0,0,0,0.16)]"
          >
            {/* Header + Search */}
            <div className="border-b border-white/[0.1] px-5 py-4">
              <div className="flex items-center justify-between">
                <h2
                  id="add-content-title"
                  className="text-sm font-semibold text-[#F8FAFC]"
                >
                  Add content
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close add content modal"
                  className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-white/[0.08] hover:text-[#F8FAFC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative mt-3">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search question types (e.g. email, rating, dropdown)..."
                  aria-label="Search question types"
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0B0E1D] py-2 pl-9 pr-8 text-sm text-[#F8FAFC] outline-none transition placeholder:text-[#64748B] focus:border-[#8B5CF6] focus:bg-[#0D1020]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear question search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#94A3B8] hover:text-[#F8FAFC]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Categorized Grid */}
            <div className="flex-1 overflow-y-auto p-5">
              {filteredByCategory.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#94A3B8]">
                  No question types match &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <div className="space-y-6">
                  {filteredByCategory.map((group) => (
                    <div key={group.category}>
                      <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                        {group.category}
                      </h3>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {group.items.map((item) => (
                          <button
                            key={item.type}
                            type="button"
                            onClick={() => {
                              onSelectType(item.type);
                              onClose();
                            }}
                            className="group flex items-start gap-3 rounded-xl border border-white/[0.1] bg-[#0D1020] p-3 text-left transition hover:border-[#8B5CF6]/55 hover:bg-[#0B0E1D] focus:outline-none focus:ring-2 focus:ring-[#191919]"
                          >
                            <div
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition group-hover:scale-105"
                              style={{
                                backgroundColor: item.bgColor,
                                color: item.textColor,
                              }}
                            >
                              <QuestionTypeIcon
                                type={item.type}
                                className="h-4 w-4"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#F8FAFC]">
                                {item.label}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
                                {item.description}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
