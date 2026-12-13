"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  FileCheck2,
  Loader2,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { extractErrorMessage } from "@/lib/api";
import { isDarkColor } from "@/lib/validation";
import { formsService } from "@/services/formsService";
import type { Question, ThemeConfig } from "@/types/form";

interface QuestionAnswerInputProps {
  question: Question;
  value: unknown;
  onChange: (value: unknown) => void;
  onAdvance?: () => void;
  theme?: ThemeConfig;
  shareId?: string | null;
  readOnlyPreview?: boolean;
  autoFocus?: boolean;
}

const OPTION_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function QuestionAnswerInput({
  question,
  value,
  onChange,
  onAdvance,
  theme,
  shareId,
  readOnlyPreview = false,
  autoFocus = false,
}: QuestionAnswerInputProps) {
  const accent = theme?.accent_color || "#0445AF";
  const bg = theme?.background_color || "#FFFFFF";
  const darkBg = isDarkColor(bg);
  const inkColor = theme?.text_color || (darkBg ? "#F5F5F5" : "#191919");
  const mutedInk = darkBg ? "rgba(255,255,255,0.65)" : "#737373";
  const borderColor = darkBg ? "rgba(255,255,255,0.28)" : "#D4D4D1";
  const cardBg = darkBg ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.88)";

  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (
      question.type === "ranking" &&
      !readOnlyPreview &&
      value === undefined &&
      question.options.length > 0
    ) {
      onChange(question.options.map((o) => o.value));
    }
  }, [onChange, question.id, question.options, question.type, readOnlyPreview, value]);

  useEffect(() => {
    if (!autoFocus || readOnlyPreview) return;
    const timer = setTimeout(() => {
      inputRef.current?.focus();
      textareaRef.current?.focus();
    }, 120);
    return () => clearTimeout(timer);
  }, [question.id, autoFocus, readOnlyPreview]);

  const settings = question.settings || {};

  if (question.type === "statement") {
    return (
      <div
        className="rounded-lg border px-4 py-3 text-sm"
        style={{ borderColor, color: mutedInk }}
      >
        Informational screen — click below to continue.
      </div>
    );
  }

  if (
    question.type === "short_text" ||
    question.type === "email" ||
    question.type === "phone" ||
    question.type === "website"
  ) {
    const defaultPh =
      question.type === "email"
        ? "name@example.com"
        : question.type === "phone"
        ? "+1 (555) 000-0000"
        : question.type === "website"
        ? "https://example.com"
        : "Type your answer here...";
    const placeholder = (settings.placeholder as string) || defaultPh;
    const maxLen =
      question.type === "short_text" && typeof settings.max_length === "number"
        ? settings.max_length
        : undefined;
    const htmlType =
      question.type === "email"
        ? "email"
        : question.type === "phone"
        ? "tel"
        : question.type === "website"
        ? "url"
        : "text";

    return (
      <div className="w-full">
        <input
          ref={inputRef}
          type={htmlType}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && onAdvance && !readOnlyPreview) {
              e.preventDefault();
              onAdvance();
            }
          }}
          readOnly={readOnlyPreview}
          maxLength={maxLen}
          placeholder={placeholder}
          aria-label={question.title}
          style={{ color: inkColor, borderBottomColor: borderColor }}
          className="w-full border-b-2 bg-transparent pb-2.5 text-xl outline-none transition placeholder:opacity-45 focus:border-current sm:text-2xl"
        />
        {maxLen && (
          <p className="mt-2 text-xs" style={{ color: mutedInk }}>
            {typeof value === "string" ? value.length : 0} / {maxLen} characters
          </p>
        )}
      </div>
    );
  }

  if (question.type === "long_text") {
    const placeholder =
      (settings.placeholder as string) || "Type your answer here...";
    const maxLen =
      typeof settings.max_length === "number" ? settings.max_length : undefined;

    return (
      <div className="w-full">
        <textarea
          ref={textareaRef}
          rows={3}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              (e.metaKey || e.ctrlKey) &&
              onAdvance &&
              !readOnlyPreview
            ) {
              e.preventDefault();
              onAdvance();
            }
          }}
          readOnly={readOnlyPreview}
          maxLength={maxLen}
          placeholder={placeholder}
          aria-label={question.title}
          style={{ color: inkColor, borderBottomColor: borderColor }}
          className="w-full resize-none border-b-2 bg-transparent pb-2 text-lg outline-none transition placeholder:opacity-45 focus:border-current sm:text-xl"
        />
        <div
          className="mt-2 flex items-center justify-between text-xs"
          style={{ color: mutedInk }}
        >
          <span>Shift + Enter for new line · Ctrl/Cmd + Enter to continue</span>
          {maxLen && (
            <span>
              {typeof value === "string" ? value.length : 0} / {maxLen}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (question.type === "date") {
    return (
      <div className="w-full max-w-xs">
        <input
          ref={inputRef}
          type="date"
          min={settings.min_date ? String(settings.min_date) : undefined}
          max={settings.max_date ? String(settings.max_date) : undefined}
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          readOnly={readOnlyPreview}
          aria-label={question.title}
          style={{ color: inkColor, borderBottomColor: borderColor }}
          className="w-full border-b-2 bg-transparent pb-2 text-xl outline-none transition focus:border-current"
        />
      </div>
    );
  }

  if (question.type === "number") {
    const placeholder = (settings.placeholder as string) || "Type a number...";
    const minVal =
      typeof settings.min_value === "number" ? settings.min_value : undefined;
    const maxVal =
      typeof settings.max_value === "number" ? settings.max_value : undefined;

    return (
      <div className="w-full">
        <input
          ref={inputRef}
          type="number"
          step="any"
          min={minVal}
          max={maxVal}
          value={value === null || value === undefined ? "" : String(value)}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && onAdvance && !readOnlyPreview) {
              e.preventDefault();
              onAdvance();
            }
          }}
          readOnly={readOnlyPreview}
          placeholder={placeholder}
          aria-label={question.title}
          style={{ color: inkColor, borderBottomColor: borderColor }}
          className="w-full border-b-2 bg-transparent pb-2.5 text-xl outline-none transition placeholder:opacity-45 focus:border-current sm:text-2xl"
        />
        {(minVal !== undefined || maxVal !== undefined) && (
          <p className="mt-2 text-xs" style={{ color: mutedInk }}>
            {minVal !== undefined && maxVal !== undefined
              ? `Allowed range: ${minVal} to ${maxVal}`
              : minVal !== undefined
              ? `Minimum: ${minVal}`
              : `Maximum: ${maxVal}`}
          </p>
        )}
      </div>
    );
  }

  if (question.type === "multiple_choice") {
    return (
      <div
        className="flex w-full max-w-lg flex-col gap-2.5"
        role="radiogroup"
        aria-label={question.title}
      >
        {question.options.map((opt, idx) => {
          const selected = value === opt.value;
          const letter = OPTION_LETTERS[idx] || String(idx + 1);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={readOnlyPreview}
              onClick={() => onChange(opt.value)}
              role="radio"
              aria-checked={selected}
              style={{
                backgroundColor: selected
                  ? darkBg
                    ? "rgba(255,255,255,0.16)"
                    : "rgba(4, 69, 175, 0.08)"
                  : cardBg,
                borderColor: selected ? accent : borderColor,
                color: inkColor,
              }}
              className="group flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-base font-medium transition hover:border-current"
            >
              <span className="flex items-center gap-3">
                <span
                  style={{
                    backgroundColor: selected ? accent : "transparent",
                    borderColor: selected ? accent : borderColor,
                    color: selected ? "#FFFFFF" : mutedInk,
                  }}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-semibold transition"
                >
                  {letter}
                </span>
                <span>{opt.label}</span>
              </span>
              {selected && (
                <Check className="h-4 w-4 shrink-0" style={{ color: accent }} />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "picture_choice") {
    return (
      <div
        className="grid w-full max-w-xl grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3"
        role="radiogroup"
        aria-label={question.title}
      >
        {question.options.map((opt, idx) => {
          const selected = value === opt.value;
          const letter = OPTION_LETTERS[idx] || String(idx + 1);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={readOnlyPreview}
              onClick={() => onChange(opt.value)}
              role="radio"
              aria-checked={selected}
              style={{
                backgroundColor: selected
                  ? darkBg
                    ? "rgba(255,255,255,0.18)"
                    : "rgba(4, 69, 175, 0.08)"
                  : cardBg,
                borderColor: selected ? accent : borderColor,
                color: inkColor,
              }}
              className="flex min-w-0 flex-col items-start justify-between rounded-xl border p-2.5 sm:p-3.5 text-left transition hover:border-current"
            >
              <div
                className="mb-3 flex h-16 w-full items-center justify-center rounded-lg text-lg font-bold"
                style={{
                  backgroundColor: selected ? accent : "rgba(0,0,0,0.04)",
                  color: selected ? "#FFFFFF" : mutedInk,
                }}
              >
                {letter}
              </div>
              <span className="text-sm font-medium">{opt.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "checkbox") {
    const selectedList = Array.isArray(value) ? (value as string[]) : [];
    const toggle = (val: string) => {
      if (selectedList.includes(val)) {
        onChange(selectedList.filter((item) => item !== val));
      } else {
        onChange([...selectedList, val]);
      }
    };
    return (
      <div className="flex w-full max-w-lg flex-col gap-2.5" aria-label={question.title}>
        {question.options.map((opt, idx) => {
          const checked = selectedList.includes(opt.value);
          return (
            <button
              key={opt.id}
              type="button"
              disabled={readOnlyPreview}
              onClick={() => toggle(opt.value)}
              role="checkbox"
              aria-checked={checked}
              style={{
                backgroundColor: checked
                  ? darkBg
                    ? "rgba(255,255,255,0.16)"
                    : "rgba(4, 69, 175, 0.08)"
                  : cardBg,
                borderColor: checked ? accent : borderColor,
                color: inkColor,
              }}
              className="flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-base font-medium transition hover:border-current"
            >
              <span className="flex items-center gap-3">
                <span
                  style={{
                    backgroundColor: checked ? accent : "transparent",
                    borderColor: checked ? accent : borderColor,
                    color: checked ? "#FFFFFF" : mutedInk,
                  }}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs"
                >
                  {checked ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                </span>
                <span>{opt.label}</span>
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "dropdown") {
    const placeholder =
      (settings.placeholder as string) || "Select an option...";
    return (
      <div className="relative w-full max-w-md">
        <select
          value={typeof value === "string" ? value : ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={readOnlyPreview}
          aria-label={question.title}
          style={{ color: inkColor, borderBottomColor: borderColor }}
          className="w-full appearance-none border-b-2 bg-transparent py-2.5 pr-8 text-lg outline-none transition focus:border-current sm:text-xl"
        >
          <option value="" style={{ color: "#191919" }}>
            {placeholder}
          </option>
          {question.options.map((opt) => (
            <option key={opt.id} value={opt.value} style={{ color: "#191919" }}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-1 top-1/2 h-5 w-5 -translate-y-1/2"
          style={{ color: mutedInk }}
        />
      </div>
    );
  }

  if (question.type === "yes_no") {
    const yesLabel = (settings.yes_label as string) || "Yes";
    const noLabel = (settings.no_label as string) || "No";
    const choices = [
      { key: "yes", label: yesLabel, shortcut: "Y" },
      { key: "no", label: noLabel, shortcut: "N" },
    ];

    return (
      <div
        className="flex flex-wrap gap-3"
        role="radiogroup"
        aria-label={question.title}
      >
        {choices.map((item) => {
          const selected = value === item.key;
          return (
            <button
              key={item.key}
              type="button"
              disabled={readOnlyPreview}
              onClick={() => onChange(item.key)}
              role="radio"
              aria-checked={selected}
              style={{
                backgroundColor: selected
                  ? darkBg
                    ? "rgba(255,255,255,0.16)"
                    : "rgba(4, 69, 175, 0.08)"
                  : cardBg,
                borderColor: selected ? accent : borderColor,
                color: inkColor,
              }}
              className="flex flex-1 min-w-[116px] items-center justify-between gap-3 rounded-lg border px-3.5 sm:px-4 py-3 text-base font-medium transition hover:border-current"
            >
              <span className="flex items-center gap-2.5">
                <span
                  style={{
                    backgroundColor: selected ? accent : "transparent",
                    borderColor: selected ? accent : borderColor,
                    color: selected ? "#FFFFFF" : mutedInk,
                  }}
                  className="flex h-6 w-6 items-center justify-center rounded border text-xs font-semibold"
                >
                  {item.shortcut}
                </span>
                <span>{item.label}</span>
              </span>
              {selected && <Check className="h-4 w-4" style={{ color: accent }} />}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "legal") {
    const consentText =
      (settings.consent_text as string) ||
      "I accept the terms and privacy policy.";
    const accepted = value === "accepted";
    return (
      <div className="space-y-3">
        <p className="text-sm leading-relaxed" style={{ color: mutedInk }}>
          {consentText}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            disabled={readOnlyPreview}
            onClick={() => onChange("accepted")}
            style={{
              backgroundColor: accepted ? accent : cardBg,
              borderColor: accepted ? accent : borderColor,
              color: accepted ? "#FFFFFF" : inkColor,
            }}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition"
          >
            <Check className="h-4 w-4" />
            <span>I accept</span>
          </button>
          <button
            type="button"
            disabled={readOnlyPreview}
            onClick={() => onChange("declined")}
            style={{
              backgroundColor: value === "declined" ? "#191919" : cardBg,
              borderColor: value === "declined" ? "#191919" : borderColor,
              color: value === "declined" ? "#FFFFFF" : inkColor,
            }}
            className="rounded-lg border px-4 py-2.5 text-sm font-medium transition"
          >
            I don&apos;t accept
          </button>
        </div>
      </div>
    );
  }

  if (question.type === "rating") {
    const scale =
      typeof settings.rating_scale === "number" ? settings.rating_scale : 5;
    const shape = settings.shape === "number" ? "number" : "star";
    const currentRating =
      typeof value === "number" ? value : Number(value) || 0;

    return (
      <div
        className="flex flex-wrap items-center gap-2.5"
        role="radiogroup"
        aria-label={question.title}
      >
        {Array.from({ length: scale }, (_, i) => i + 1).map((score) => {
          const isFilled =
            shape === "star" ? score <= currentRating : score === currentRating;
          return (
            <button
              key={score}
              type="button"
              disabled={readOnlyPreview}
              onClick={() => onChange(score)}
              role="radio"
              aria-checked={currentRating === score}
              aria-label={`Rate ${score} out of ${scale}`}
              style={{
                backgroundColor: isFilled
                  ? shape === "number"
                    ? accent
                    : "transparent"
                  : cardBg,
                borderColor: isFilled ? accent : borderColor,
                color:
                  isFilled && shape === "number"
                    ? "#FFFFFF"
                    : isFilled
                    ? accent
                    : inkColor,
              }}
              className={`flex flex-col items-center justify-center rounded-lg border transition hover:scale-105 ${
                shape === "star"
                  ? "h-10 w-10 sm:h-12 sm:w-12"
                  : "h-10 w-10 sm:h-11 sm:w-11 text-sm font-semibold"
              }`}
            >
              {shape === "star" ? (
                <Star
                  className="h-6 w-6"
                  fill={isFilled ? accent : "none"}
                  stroke={isFilled ? accent : mutedInk}
                />
              ) : (
                <span>{score}</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === "opinion_scale" || question.type === "nps") {
    const minV =
      question.type === "nps"
        ? 0
        : typeof settings.min_value === "number"
        ? settings.min_value
        : 1;
    const maxV =
      question.type === "nps"
        ? 10
        : typeof settings.max_value === "number"
        ? settings.max_value
        : 10;
    const scores = Array.from(
      { length: maxV - minV + 1 },
      (_, i) => minV + i
    );
    const currentScore =
      value === null || value === undefined || value === ""
        ? null
        : Number(value);

    return (
      <div className="w-full max-w-xl">
        <div
          className="flex flex-wrap gap-1.5"
          role="radiogroup"
          aria-label={question.title}
        >
          {scores.map((score) => {
            const selected = currentScore === score;
            return (
              <button
                key={score}
                type="button"
                disabled={readOnlyPreview}
                onClick={() => onChange(score)}
                role="radio"
                aria-checked={selected}
                style={{
                  backgroundColor: selected ? accent : cardBg,
                  borderColor: selected ? accent : borderColor,
                  color: selected ? "#FFFFFF" : inkColor,
                }}
                className="flex h-10 sm:h-11 min-w-[36px] sm:min-w-[40px] flex-1 items-center justify-center rounded-lg border text-sm font-semibold transition hover:border-current"
              >
                {score}
              </button>
            );
          })}
        </div>
        <div
          className="mt-2 flex items-center justify-between text-xs"
          style={{ color: mutedInk }}
        >
          <span>{(settings.left_label as string) || "Low"}</span>
          <span>{(settings.right_label as string) || "High"}</span>
        </div>
      </div>
    );
  }

  if (question.type === "ranking") {
    const currentOrder: string[] = Array.isArray(value)
      ? (value as string[])
      : question.options.map((o) => o.value);
    const optionMap = new Map(question.options.map((o) => [o.value, o.label]));

    const moveItem = (idx: number, delta: -1 | 1) => {
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= currentOrder.length) return;
      const copy = [...currentOrder];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      onChange(copy);
    };

    return (
      <div className="w-full max-w-lg space-y-2" aria-label={question.title}>
        {currentOrder.map((val, idx) => (
          <div
            key={val}
            style={{ backgroundColor: cardBg, borderColor, color: inkColor }}
            className="flex items-center justify-between rounded-lg border px-3.5 py-2.5"
          >
            <span className="flex min-w-0 flex-1 items-center gap-3 text-sm font-medium">
              <span
                style={{ backgroundColor: accent, color: "#FFFFFF" }}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-semibold"
              >
                {idx + 1}
              </span>
              <span className="min-w-0 break-words">{optionMap.get(val) || val}</span>
            </span>
            {!readOnlyPreview && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveItem(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move up"
                  className="rounded p-2 sm:p-1.5 hover:bg-black/5 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(idx, 1)}
                  disabled={idx === currentOrder.length - 1}
                  aria-label="Move down"
                  className="rounded p-2 sm:p-1.5 hover:bg-black/5 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (question.type === "address") {
    const addr = (value && typeof value === "object" ? value : {}) as Record<
      string,
      string
    >;
    const updateField = (field: string, val: string) => {
      onChange({ ...addr, [field]: val });
    };
    return (
      <div className="grid w-full max-w-lg grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="text"
          readOnly={readOnlyPreview}
          value={addr.street || ""}
          onChange={(e) => updateField("street", e.target.value)}
          placeholder="Street address"
          style={{ color: inkColor, borderBottomColor: borderColor }}
          className="border-b-2 bg-transparent py-2 text-base outline-none focus:border-current sm:col-span-2"
        />
        <input
          type="text"
          readOnly={readOnlyPreview}
          value={addr.city || ""}
          onChange={(e) => updateField("city", e.target.value)}
          placeholder="City"
          style={{ color: inkColor, borderBottomColor: borderColor }}
          className="border-b-2 bg-transparent py-2 text-base outline-none focus:border-current"
        />
        <input
          type="text"
          readOnly={readOnlyPreview}
          value={addr.state || ""}
          onChange={(e) => updateField("state", e.target.value)}
          placeholder="State / Province"
          style={{ color: inkColor, borderBottomColor: borderColor }}
          className="border-b-2 bg-transparent py-2 text-base outline-none focus:border-current"
        />
        <input
          type="text"
          readOnly={readOnlyPreview}
          value={addr.postal_code || ""}
          onChange={(e) => updateField("postal_code", e.target.value)}
          placeholder="Postal / ZIP code"
          style={{ color: inkColor, borderBottomColor: borderColor }}
          className="border-b-2 bg-transparent py-2 text-base outline-none focus:border-current"
        />
        <input
          type="text"
          readOnly={readOnlyPreview}
          value={addr.country || ""}
          onChange={(e) => updateField("country", e.target.value)}
          placeholder="Country"
          style={{ color: inkColor, borderBottomColor: borderColor }}
          className="border-b-2 bg-transparent py-2 text-base outline-none focus:border-current"
        />
      </div>
    );
  }

  if (question.type === "matrix") {
    const rows = Array.isArray(settings.rows) ? settings.rows : ["Item 1"];
    const cols = Array.isArray(settings.columns)
      ? settings.columns
      : ["Poor", "Fair", "Good"];
    const matrixVal = (
      value && typeof value === "object" ? value : {}
    ) as Record<string, string>;

    return (
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              <th className="py-2 pr-4 font-medium" style={{ color: mutedInk }} />
              {cols.map((col) => (
                <th
                  key={col}
                  className="px-3 py-2 text-center text-xs font-semibold"
                  style={{ color: mutedInk }}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row} style={{ borderTop: `1px solid ${borderColor}` }}>
                <td className="py-3 pr-4 font-medium" style={{ color: inkColor }}>
                  {row}
                </td>
                {cols.map((col) => {
                  const selected = matrixVal[row] === col;
                  return (
                    <td key={col} className="px-3 py-3 text-center">
                      <button
                        type="button"
                        disabled={readOnlyPreview}
                        onClick={() => onChange({ ...matrixVal, [row]: col })}
                        aria-label={`${row}: ${col}`}
                        style={{
                          borderColor: selected ? accent : borderColor,
                          backgroundColor: selected ? accent : "transparent",
                        }}
                        className="inline-flex h-5 w-5 items-center justify-center rounded-full border-2 transition"
                      >
                        {selected && (
                          <span className="h-2 w-2 rounded-full bg-white" />
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (question.type === "file_upload") {
    const uploaded = value as
      | { asset_id: string; filename: string; size_bytes: number }
      | undefined;

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || readOnlyPreview) return;
      if (!shareId) {
        // Preview mode local metadata placeholder
        onChange({
          asset_id: "preview-file",
          filename: file.name,
          size_bytes: file.size,
        });
        return;
      }
      try {
        setUploading(true);
        setUploadError(null);
        const asset = await formsService.uploadPublicFile(
          shareId,
          file,
          question.id
        );
        onChange({
          asset_id: asset.id,
          filename: asset.original_filename,
          size_bytes: asset.size_bytes,
          download_url: asset.download_url,
        });
      } catch (err) {
        setUploadError(extractErrorMessage(err, "Upload failed"));
      } finally {
        setUploading(false);
      }
    };

    return (
      <div className="w-full max-w-md space-y-2">
        {uploaded?.asset_id ? (
          <div
            style={{ backgroundColor: cardBg, borderColor }}
            className="flex items-center justify-between rounded-xl border px-4 py-3"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <FileCheck2 className="h-5 w-5 shrink-0 text-emerald-600" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" style={{ color: inkColor }}>
                  {uploaded.filename}
                </p>
                <p className="text-xs" style={{ color: mutedInk }}>
                  {(uploaded.size_bytes / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            {!readOnlyPreview && (
              <button
                type="button"
                onClick={() => onChange(null)}
                aria-label="Remove uploaded file"
                className="rounded p-1 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <label
            style={{ borderColor, color: inkColor, backgroundColor: cardBg }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-7 text-center transition hover:border-current"
          >
            {uploading ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <UploadCloud className="h-6 w-6 opacity-70" />
            )}
            <span className="mt-2 text-sm font-medium">
              {uploading ? "Uploading..." : "Click to choose a file"}
            </span>
            <span className="mt-1 text-xs" style={{ color: mutedInk }}>
              PDF, PNG, JPG, TXT, CSV, DOCX · Max {settings.max_size_mb || 5} MB
            </span>
            <input
              type="file"
              disabled={readOnlyPreview || uploading}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        )}
        {uploadError && (
          <p className="text-xs font-medium text-rose-600">{uploadError}</p>
        )}
      </div>
    );
  }

  return null;
}
