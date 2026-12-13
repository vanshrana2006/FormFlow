"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, Monitor, Plus, Smartphone, Sparkles } from "lucide-react";
import { QuestionAnswerInput } from "@/components/questions/QuestionAnswerInput";
import { resolveBackendUrl } from "@/lib/api";
import { getThemeFontClass, isDarkColor } from "@/lib/validation";
import type { FormDetail, Question, WelcomeScreenConfig } from "@/types/form";

interface BuilderCanvasProps {
  form: FormDetail;
  selectedQuestion: Question | null;
  selectedWelcome: boolean;
  selectedEnding: boolean;
  questionIndex: number;
  onChangeQuestion: (patch: Partial<Question>) => void;
  onChangeWelcome: (patch: Partial<WelcomeScreenConfig>) => void;
  onChangeThankYou: (message: string) => void;
  onOpenAddContent: () => void;
}

export function BuilderCanvas({
  form,
  selectedQuestion,
  selectedWelcome,
  selectedEnding,
  questionIndex,
  onChangeQuestion,
  onChangeWelcome,
  onChangeThankYou,
  onOpenAddContent,
}: BuilderCanvasProps) {
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const theme = form.theme;
  const bg = theme?.background_color || "#FFFFFF";
  const accent = theme?.accent_color || "#191919";
  const darkBg = isDarkColor(bg);
  const ink = theme?.text_color || (darkBg ? "#F5F5F5" : "#191919");
  const buttonText = theme?.button_text_color || "#FFFFFF";
  const mutedInk = darkBg ? "rgba(255,255,255,0.65)" : "#737373";
  const fontClass = getThemeFontClass(theme?.font_family);
  const alignCenter = theme?.alignment === "center";
  const buttonRadius =
    theme?.button_style === "pill"
      ? "rounded-full"
      : theme?.button_style === "square"
      ? "rounded-none"
      : "rounded-md";
  const resolvedLogo = theme?.logo_url ? resolveBackendUrl(theme.logo_url) : null;
  const resolvedBgImage = theme?.background_image_url
    ? resolveBackendUrl(theme.background_image_url)
    : null;

  return (
    <section
      aria-label="Question canvas"
      className="bg-studio-dots flex flex-1 flex-col items-center justify-center overflow-y-auto p-4 sm:p-8"
    >
      {/* Subtle Studio Viewport Toolbar */}
      <div className="mb-3 flex w-full max-w-3xl items-center justify-between text-xs text-[#8E9099]">
        <span className="font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[#A4A6B0]">
          {selectedWelcome
            ? "STAGE // WELCOME"
            : selectedEnding
            ? "STAGE // END SCREEN"
            : selectedQuestion
            ? `QUESTION // ${String(questionIndex + 1).padStart(2, "0")}`
            : "STAGE // CANVAS"}
        </span>
        <div className="inline-flex items-center rounded-[4px] border border-white/[0.12] bg-[#0F0F13] p-0.5">
          <button
            type="button"
            onClick={() => setViewport("desktop")}
            title="Desktop canvas"
            aria-label="Desktop canvas preview"
            className={`rounded-[3px] p-1.5 transition ${
              viewport === "desktop"
                ? "bg-[#F4F3EE] text-[#08080A]"
                : "text-[#8E9099] hover:text-[#F4F3EE]"
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewport("mobile")}
            title="Mobile canvas"
            aria-label="Mobile canvas preview"
            className={`rounded-[3px] p-1.5 transition ${
              viewport === "mobile"
                ? "bg-[#F4F3EE] text-[#08080A]"
                : "text-[#8E9099] hover:text-[#F4F3EE]"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div
        style={{
          backgroundColor: bg,
          backgroundImage: resolvedBgImage
            ? `linear-gradient(rgba(255,255,255,0.82), rgba(255,255,255,0.82)), url(${resolvedBgImage})`
            : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        className={`relative flex min-h-[340px] sm:min-h-[460px] w-full flex-col justify-center rounded-[6px] border border-white/[0.16] shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)] transition-all ${
          viewport === "mobile"
            ? "max-w-[390px] px-5 py-8 sm:px-6 sm:py-10"
            : "max-w-3xl px-5 py-8 sm:px-12 sm:py-12"
        } ${fontClass}`}
      >
        {resolvedLogo && (
          <div className="mb-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolvedLogo}
              alt="Brand logo"
              className="h-8 w-auto max-w-[140px] object-contain"
            />
          </div>
        )}

        {selectedWelcome ? (
          <div className="mx-auto w-full max-w-xl text-center">
            <div
              className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full"
              style={{
                backgroundColor: darkBg ? "rgba(255,255,255,0.12)" : "#EFF6FF",
                color: darkBg ? "#FFFFFF" : "#1D4ED8",
              }}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <p
              className="mb-2 text-xs font-semibold uppercase tracking-wider"
              style={{ color: mutedInk }}
            >
              Welcome screen ({form.welcome_screen?.enabled ? "Enabled" : "Disabled"})
            </p>
            <input
              type="text"
              value={form.welcome_screen?.title || ""}
              onChange={(e) => onChangeWelcome({ title: e.target.value })}
              placeholder="Welcome headline..."
              aria-label="Welcome screen title"
              style={{ color: ink }}
              className="w-full rounded-lg border border-transparent bg-transparent p-1.5 text-center text-2xl font-semibold outline-none transition hover:border-[#E5E5E3]/60 focus:border-[#D4D4D1]"
            />
            <textarea
              rows={2}
              value={form.welcome_screen?.description || ""}
              onChange={(e) => onChangeWelcome({ description: e.target.value })}
              placeholder="Optional welcome description..."
              aria-label="Welcome screen description"
              style={{ color: mutedInk }}
              className="mt-2 w-full resize-none rounded-lg border border-transparent bg-transparent p-1.5 text-center text-base outline-none transition hover:border-[#E5E5E3]/60 focus:border-[#D4D4D1]"
            />
            <div className="mt-6">
              <span
                style={{ backgroundColor: accent, color: buttonText }}
                className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold ${buttonRadius}`}
              >
                {form.welcome_screen?.button_text || "Start"}
              </span>
            </div>
          </div>
        ) : selectedEnding ? (
          <div className="mx-auto w-full max-w-xl text-center">
            <div
              className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full"
              style={{
                backgroundColor: darkBg ? "rgba(255,255,255,0.12)" : "#ECFDF5",
                color: darkBg ? "#FFFFFF" : "#059669",
              }}
            >
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p
              className="mb-2 text-xs font-semibold uppercase tracking-wider"
              style={{ color: mutedInk }}
            >
              Thank you screen
            </p>
            <textarea
              rows={3}
              value={form.thank_you_message}
              onChange={(e) => onChangeThankYou(e.target.value)}
              placeholder="Write your thank-you message..."
              aria-label="Thank you message"
              style={{ color: ink }}
              className="w-full resize-none rounded-lg border border-transparent bg-transparent p-2 text-center text-2xl font-semibold leading-snug outline-none transition hover:border-[#E5E5E3]/60 focus:border-[#D4D4D1]"
            />
            <p className="mt-3 text-sm" style={{ color: mutedInk }}>
              Respondents see this message immediately after submitting the form.
            </p>
          </div>
        ) : !selectedQuestion ? (
          <div className="text-center">
            <h2 className="text-xl font-semibold" style={{ color: ink }}>
              Start building your form
            </h2>
            <p className="mt-2 text-sm" style={{ color: mutedInk }}>
              Add your first question to customize it on the canvas.
            </p>
            <button
              type="button"
              onClick={onOpenAddContent}
              className={`mt-6 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium shadow-xs transition hover:opacity-90 ${buttonRadius}`}
              style={{ backgroundColor: accent, color: buttonText }}
            >
              <Plus className="h-4 w-4" />
              <span>Add content</span>
            </button>
          </div>
        ) : (
          <div className={`mx-auto w-full max-w-xl ${alignCenter ? "text-center" : ""}`}>
            <div className={`flex items-start gap-2.5 ${alignCenter ? "justify-center" : ""}`}>
              {(form.settings?.show_question_numbers ?? true) && (
                <div
                  className="mt-1.5 flex shrink-0 items-center gap-1 text-sm font-semibold"
                  style={{ color: accent }}
                >
                  <span>{questionIndex + 1}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-1">
                  <input
                    type="text"
                    value={selectedQuestion.title}
                    onChange={(e) =>
                      onChangeQuestion({ title: e.target.value })
                    }
                    placeholder="Your question here..."
                    aria-label="Question title"
                    style={{ color: ink }}
                    className={`w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-lg sm:text-2xl font-medium leading-snug outline-none transition placeholder:opacity-40 hover:border-[#E5E5E3]/70 focus:border-[#D4D4D1] ${
                      alignCenter ? "text-center" : ""
                    }`}
                  />
                  {selectedQuestion.required && (
                    <span
                      className="mt-1 text-lg font-semibold text-rose-500"
                      title="Required question"
                    >
                      *
                    </span>
                  )}
                </div>

                <input
                  type="text"
                  value={selectedQuestion.description ?? ""}
                  onChange={(e) =>
                    onChangeQuestion({
                      description: e.target.value || null,
                    })
                  }
                  placeholder="Description (optional)"
                  aria-label="Question description"
                  style={{ color: mutedInk }}
                  className={`mt-1.5 w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 text-base outline-none transition placeholder:opacity-70 hover:border-[#E5E5E3]/70 focus:border-[#D4D4D1] ${
                    alignCenter ? "text-center" : ""
                  }`}
                />
              </div>
            </div>

            <div className="mt-5 sm:mt-7 pl-0 sm:pl-7">
              <QuestionAnswerInput
                question={selectedQuestion}
                value={null}
                onChange={() => {}}
                theme={theme}
                readOnlyPreview
              />

              <div className="mt-7 flex items-center gap-3">
                <span
                  style={{ backgroundColor: accent, color: buttonText }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold ${buttonRadius}`}
                >
                  {selectedQuestion.type === "statement"
                    ? (selectedQuestion.settings?.button_text as string) || "Continue"
                    : theme?.button_text || "OK"}
                </span>
                <span className="text-xs" style={{ color: mutedInk }}>
                  press <strong>Enter ↵</strong>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
