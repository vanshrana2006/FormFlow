"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import { FormFlowMark } from "@/components/common/FormFlowLogo";
import { QuestionAnswerInput } from "@/components/questions/QuestionAnswerInput";
import {
  ApiValidationError,
  extractErrorMessage,
  resolveBackendUrl,
} from "@/lib/api";
import { resolveNextStep } from "@/lib/logic";
import {
  getThemeFontClass,
  isDarkColor,
  isSafeHttpUrl,
  validateQuestionAnswer,
} from "@/lib/validation";
import { formsService } from "@/services/formsService";
import type {
  FormSettingsConfig,
  LogicRule,
  PublicForm,
  Question,
  ThemeConfig,
  WelcomeScreenConfig,
} from "@/types/form";
import axios from "axios";

interface ConversationalFormPlayerProps {
  form: {
    title: string;
    description: string | null;
    share_id?: string | null;
    theme: ThemeConfig;
    welcome_screen?: WelcomeScreenConfig;
    settings?: FormSettingsConfig;
    thank_you_message: string;
    questions: Question[];
    logic_rules?: LogicRule[];
  };
  mode: "public" | "preview";
  onClosePreview?: () => void;
}

const OPTION_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function ConversationalFormPlayer({
  form,
  mode,
  onClosePreview,
}: ConversationalFormPlayerProps) {
  const orderedQuestions = useMemo(
    () => [...form.questions].sort((a, b) => a.position - b.position),
    [form.questions]
  );
  const logicRules = useMemo(() => form.logic_rules || [], [form.logic_rules]);

  const welcomeEnabled = Boolean(form.welcome_screen?.enabled);
  const [onWelcome, setOnWelcome] = useState(welcomeEnabled);
  const [historyStack, setHistoryStack] = useState<number[]>([0]);
  const currentIndex = historyStack[historyStack.length - 1] ?? 0;

  const [direction, setDirection] = useState<1 | -1>(1);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [thankYouText, setThankYouText] = useState(form.thank_you_message);
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);

  const submittingRef = useRef(false);
  const submittedRef = useRef(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clientSubmissionIdRef = useRef(
    `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setThankYouText(form.thank_you_message);
  }, [form.thank_you_message]);

  useEffect(() => {
    if (mode === "preview") {
      setOnWelcome(Boolean(form.welcome_screen?.enabled));
    }
  }, [form.welcome_screen?.enabled, mode]);

  const currentQuestion = orderedQuestions[currentIndex] ?? null;
  const totalQuestions = orderedQuestions.length;

  const progressPercent = completed
    ? 100
    : onWelcome || totalQuestions === 0
    ? 0
    : Math.round(((currentIndex + 1) / totalQuestions) * 100);

  const theme = form.theme;
  const bg = theme?.background_color || "#FFFFFF";
  const accent = theme?.accent_color || "#0445AF";
  const darkBg = isDarkColor(bg);
  const ink = theme?.text_color || (darkBg ? "#F5F5F5" : "#191919");
  const buttonTextColor = theme?.button_text_color || "#FFFFFF";
  const mutedInk = darkBg ? "rgba(255,255,255,0.68)" : "#737373";
  const fontClass = getThemeFontClass(theme?.font_family);
  const showProgressBar = form.settings?.show_progress_bar ?? true;
  const showQuestionNumbers = form.settings?.show_question_numbers ?? true;

  const widthClass =
    theme?.form_width === "narrow"
      ? "max-w-xl"
      : theme?.form_width === "wide"
      ? "max-w-3xl"
      : "max-w-2xl";
  const alignClass =
    theme?.alignment === "center" ? "text-center items-center" : "text-left";
  const buttonRadiusClass =
    theme?.button_style === "pill"
      ? "rounded-full"
      : theme?.button_style === "square"
      ? "rounded-none"
      : "rounded-md";
  const titleSizeClass =
    theme?.font_size === "sm"
      ? "text-xl sm:text-2xl"
      : theme?.font_size === "lg"
      ? "text-3xl sm:text-4xl"
      : "text-2xl sm:text-[28px]";

  const handleAnswerChange = useCallback((questionId: string, val: unknown) => {
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
    setFieldError(null);
    setSubmitError(null);
  }, []);

  const handleSubmitForm = useCallback(
    async (logicRedirect: string | null) => {
      if (submittingRef.current || submittedRef.current) return;

      if (mode === "preview") {
        setRedirectUrl(logicRedirect || form.settings?.redirect_url || null);
        setCompleted(true);
        return;
      }

      if (!form.share_id) {
        setSubmitError("This form does not have an active share link.");
        return;
      }

      try {
        submittingRef.current = true;
        setSubmitting(true);
        setSubmitError(null);

        const payloadAnswers = orderedQuestions.map((q) => ({
          question_id: q.id,
          value: answers[q.id] ?? null,
        }));

        const result = await formsService.submitPublicResponse(form.share_id, {
          answers: payloadAnswers,
          client_submission_id: clientSubmissionIdRef.current,
        });
        submittedRef.current = true;
        setThankYouText(result.thank_you_message);
        const rawRedirect =
          result.redirect_url || logicRedirect || form.settings?.redirect_url || null;
        const safeRedirect = isSafeHttpUrl(rawRedirect) ? rawRedirect : null;
        setRedirectUrl(safeRedirect);
        setCompleted(true);
        if (safeRedirect && typeof window !== "undefined") {
          if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
          redirectTimerRef.current = setTimeout(() => {
            window.location.assign(safeRedirect);
          }, 1500);
        }
      } catch (err) {
        if (axios.isAxiosError(err) && err.response?.status === 422) {
          const data = err.response.data as ApiValidationError | undefined;
          if (data?.errors) {
            const firstFailingIndex = orderedQuestions.findIndex(
              (q) => q.id in data.errors!
            );
            if (firstFailingIndex !== -1) {
              const failingQ = orderedQuestions[firstFailingIndex];
              setDirection(-1);
              setHistoryStack([firstFailingIndex]);
              setFieldError(data.errors[failingQ.id]);
              return;
            }
          }
        }
        setSubmitError(
          extractErrorMessage(
            err,
            "Unable to submit your response. Please try again."
          )
        );
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [answers, form.settings?.redirect_url, form.share_id, mode, orderedQuestions]
  );

  const nextResolution = useMemo(() => {
    if (onWelcome || !currentQuestion) {
      return { nextQuestionIndex: 0, shouldFinish: false, redirectUrl: null };
    }
    return resolveNextStep(orderedQuestions, logicRules, currentIndex, answers);
  }, [answers, currentIndex, currentQuestion, logicRules, onWelcome, orderedQuestions]);

  const handleNext = useCallback(() => {
    if (onWelcome) {
      setDirection(1);
      setOnWelcome(false);
      setHistoryStack([0]);
      return;
    }
    if (!currentQuestion || submitting) return;

    const error = validateQuestionAnswer(
      currentQuestion,
      answers[currentQuestion.id]
    );
    if (error) {
      setFieldError(error);
      return;
    }

    setFieldError(null);
    const resolution = resolveNextStep(
      orderedQuestions,
      logicRules,
      currentIndex,
      answers
    );

    if (resolution.shouldFinish || resolution.nextQuestionIndex === null) {
      void handleSubmitForm(resolution.redirectUrl);
    } else {
      setDirection(1);
      setHistoryStack((prev) => [...prev, resolution.nextQuestionIndex!]);
    }
  }, [
    answers,
    currentIndex,
    currentQuestion,
    handleSubmitForm,
    logicRules,
    onWelcome,
    orderedQuestions,
    submitting,
  ]);

  const handlePrev = useCallback(() => {
    if (submitting) return;
    setFieldError(null);
    setSubmitError(null);
    if (historyStack.length > 1) {
      setDirection(-1);
      setHistoryStack((prev) => prev.slice(0, -1));
    } else if (welcomeEnabled && !onWelcome) {
      setDirection(-1);
      setOnWelcome(true);
    }
  }, [historyStack.length, onWelcome, submitting, welcomeEnabled]);

  const handleResetPreview = () => {
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    submittingRef.current = false;
    submittedRef.current = false;
    clientSubmissionIdRef.current = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    setAnswers({});
    setHistoryStack([0]);
    setOnWelcome(welcomeEnabled);
    setDirection(1);
    setFieldError(null);
    setSubmitError(null);
    setRedirectUrl(null);
    setCompleted(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (mode === "preview" && e.key === "Escape" && onClosePreview) {
        e.preventDefault();
        onClosePreview();
        return;
      }

      if (completed) return;

      const target = e.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      const isTypingField =
        tagName === "input" || tagName === "textarea" || tagName === "select";

      if (onWelcome) {
        if (e.key === "Enter") {
          e.preventDefault();
          handleNext();
        }
        return;
      }

      if (!currentQuestion) return;

      if (!isTypingField) {
        if (e.key === "Enter" || e.key === "ArrowDown") {
          e.preventDefault();
          handleNext();
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          handlePrev();
          return;
        }

        const keyUpper = e.key.toUpperCase();
        if (currentQuestion.type === "yes_no") {
          if (keyUpper === "Y") {
            e.preventDefault();
            handleAnswerChange(currentQuestion.id, "yes");
            return;
          }
          if (keyUpper === "N") {
            e.preventDefault();
            handleAnswerChange(currentQuestion.id, "no");
            return;
          }
        }

        if (
          currentQuestion.type === "multiple_choice" ||
          currentQuestion.type === "picture_choice"
        ) {
          const letterIdx = OPTION_LETTERS.indexOf(keyUpper);
          if (letterIdx !== -1 && letterIdx < currentQuestion.options.length) {
            e.preventDefault();
            handleAnswerChange(
              currentQuestion.id,
              currentQuestion.options[letterIdx].value
            );
            return;
          }
        }

        if (currentQuestion.type === "rating") {
          const num = Number(e.key);
          const scale =
            typeof currentQuestion.settings?.rating_scale === "number"
              ? currentQuestion.settings.rating_scale
              : 5;
          if (Number.isInteger(num) && num >= 1 && num <= scale && num <= 9) {
            e.preventDefault();
            handleAnswerChange(currentQuestion.id, num);
            return;
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    completed,
    currentQuestion,
    handleAnswerChange,
    handleNext,
    handlePrev,
    mode,
    onClosePreview,
    onWelcome,
  ]);

  const isTerminalStep = nextResolution.shouldFinish;

  return (
    <div
      style={{
        backgroundColor: bg,
        color: ink,
        backgroundImage: theme?.background_image_url
          ? `linear-gradient(rgba(255,255,255,0.82), rgba(255,255,255,0.82)), url(${resolveBackendUrl(theme.background_image_url)})`
          : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
      className={`relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] ${fontClass}`}
    >
      {/* Top Progress Bar */}
      {showProgressBar && (
        <div className="fixed left-0 right-0 top-0 z-30 h-1 bg-black/15">
          <motion.div
            className="h-full"
            style={{
              backgroundColor: accent,
            }}
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        </div>
      )}

      {/* Top Bar */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          {theme?.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolveBackendUrl(theme.logo_url)}
              alt={`${form.title} logo`}
              className="h-7 w-auto max-w-[120px] rounded-[3px] object-contain"
            />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium" style={{ color: ink }}>
              {form.title}
            </p>
            {form.description && !completed && !onWelcome && currentIndex === 0 && (
              <p className="mt-0.5 truncate text-xs" style={{ color: mutedInk }}>
                {form.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === "preview" && (
            <>
              <span className="font-mono-tech hidden rounded-[3px] border border-[#111113]/20 bg-[#F4F3EE] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#111113] sm:inline-flex">
                Live Preview
              </span>
              <button
                type="button"
                onClick={handleResetPreview}
                title="Restart preview"
                className="inline-flex items-center gap-1 rounded-[4px] border border-[#111113]/20 bg-[#F4F3EE] px-2.5 py-1.5 text-xs font-medium text-[#111113] transition hover:bg-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden xs:inline sm:inline">Restart</span>
              </button>
              {onClosePreview && (
                <button
                  type="button"
                  onClick={onClosePreview}
                  aria-label="Close preview"
                  className="inline-flex items-center gap-1 rounded-[4px] bg-[#111113] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#F4F3EE] transition hover:bg-black"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Exit preview</span>
                </button>
              )}
            </>
          )}
          {mode === "public" && !completed && !onWelcome && totalQuestions > 0 && (
            <span className="font-mono-tech text-xs font-medium" style={{ color: mutedInk }}>
              {String(currentIndex + 1).padStart(2, "0")} / {String(totalQuestions).padStart(2, "0")}
            </span>
          )}
        </div>
      </header>

      {/* Main Conversational Stage */}
      <main
        className={`mx-auto flex w-full ${widthClass} flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-12 ${alignClass}`}
      >
        {totalQuestions === 0 ? (
          <div className="text-center">
            <h2 className="text-2xl font-semibold">No questions available</h2>
            <p className="mt-2 text-sm" style={{ color: mutedInk }}>
              {mode === "preview"
                ? "Add at least one question in the builder to preview this form."
                : "This form does not have any questions configured yet."}
            </p>
          </div>
        ) : completed ? (
          <motion.div
            key="thank-you"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="text-center"
          >
            <div
              className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full"
              style={{
                backgroundColor: darkBg ? "rgba(255,255,255,0.12)" : "#ECFDF5",
                color: darkBg ? "#FFFFFF" : "#059669",
              }}
            >
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h2 className="text-2xl font-semibold leading-snug sm:text-3xl">
              {thankYouText || "Thank you for completing this form!"}
            </h2>
            <p className="mt-3 text-sm" style={{ color: mutedInk }}>
              {mode === "preview"
                ? "Preview completed. In the live form, responses are saved to the database."
                : "Your response has been recorded."}
            </p>

            {isSafeHttpUrl(redirectUrl) && redirectUrl && (
              <div className="mt-5">
                <a
                  href={redirectUrl}
                  rel="noopener noreferrer"
                  style={{ backgroundColor: accent, color: buttonTextColor }}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold ${buttonRadiusClass}`}
                >
                  <span>Continue</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            )}

            {mode === "preview" && (
              <button
                type="button"
                onClick={handleResetPreview}
                style={{ backgroundColor: accent, color: buttonTextColor }}
                className={`mt-8 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold transition hover:opacity-90 ${buttonRadiusClass}`}
              >
                <RotateCcw className="h-4 w-4" />
                <span>Test again</span>
              </button>
            )}
          </motion.div>
        ) : onWelcome ? (
          <motion.div
            key="welcome-screen"
            initial={{ opacity: 0.95, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="space-y-5"
          >
            <div
              className="font-mono-tech inline-flex items-center gap-2 rounded-[3px] border border-current/15 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em]"
              style={{ color: mutedInk }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: accent }}
              />
              <span>
                {totalQuestions}{" "}
                {totalQuestions === 1 ? "QUESTION" : "QUESTIONS"} · INTERACTIVE FLOW
              </span>
            </div>
            <h1 className="font-display break-words text-2xl font-semibold leading-tight tracking-[-0.025em] sm:text-4xl">
              {form.welcome_screen?.title || form.title}
            </h1>
            {(form.welcome_screen?.description || form.description) && (
              <p
                className="text-base leading-relaxed sm:text-lg"
                style={{ color: mutedInk }}
              >
                {form.welcome_screen?.description || form.description}
              </p>
            )}
            <div className="pt-2">
              <button
                type="button"
                data-testid="welcome-start-btn"
                onClick={handleNext}
                style={{ backgroundColor: accent, color: buttonTextColor }}
                className={`inline-flex items-center gap-2 px-6 py-3 text-base font-semibold shadow-xs transition hover:opacity-90 ${buttonRadiusClass}`}
              >
                <span>{form.welcome_screen?.button_text || "Start"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="ml-3 text-xs" style={{ color: mutedInk }}>
                press{" "}
                <strong className="font-mono rounded-[2px] border border-current/20 px-1.5 py-0.5 text-[11px]">
                  Enter ↵
                </strong>
              </span>
            </div>
          </motion.div>
        ) : (
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentQuestion.id}
              custom={direction}
              initial={{ opacity: 0, y: direction > 0 ? 24 : -24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: direction > 0 ? -24 : 24 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="w-full"
            >
              {/* Question Header */}
              <div
                className={`flex items-start gap-2.5 ${
                  theme?.alignment === "center" ? "justify-center" : ""
                }`}
              >
                {showQuestionNumbers && (
                  <div
                    className="mt-1 flex shrink-0 items-center gap-1 text-sm font-semibold"
                    style={{ color: accent }}
                  >
                    <span>{currentIndex + 1}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h2 className={`${titleSizeClass} break-words font-medium leading-snug`}>
                    {currentQuestion.title}
                    {currentQuestion.required && (
                      <span className="ml-1 text-rose-500" aria-label="required">
                        *
                      </span>
                    )}
                  </h2>

                  {currentQuestion.description && (
                    <p
                      className="mt-2 break-words text-sm leading-relaxed sm:text-lg"
                      style={{ color: mutedInk }}
                    >
                      {currentQuestion.description}
                    </p>
                  )}
                </div>
              </div>

              {/* Answer Input */}
              <div className={`mt-5 sm:mt-7 ${showQuestionNumbers ? "pl-0 sm:pl-7" : ""}`}>
                <QuestionAnswerInput
                  question={currentQuestion}
                  value={answers[currentQuestion.id]}
                  onChange={(val) =>
                    handleAnswerChange(currentQuestion.id, val)
                  }
                  onAdvance={handleNext}
                  theme={theme}
                  shareId={mode === "public" ? form.share_id : null}
                  autoFocus
                />

                {(fieldError || submitError) && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    role="alert"
                    className="mt-4 inline-flex items-center gap-2 rounded-[4px] border border-[#FF3D00]/45 bg-[#FF3D00]/12 px-3 py-2 text-sm font-medium text-[#FF3D00]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{fieldError || submitError}</span>
                  </motion.div>
                )}

                <div className="mt-7 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={submitting}
                    style={{ backgroundColor: accent, color: buttonTextColor }}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold shadow-xs transition hover:opacity-90 disabled:opacity-60 ${buttonRadiusClass}`}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>
                        {isTerminalStep
                          ? "Submit"
                          : currentQuestion.type === "statement"
                          ? (currentQuestion.settings?.button_text as string) ||
                            "Continue"
                          : theme?.button_text || "OK"}
                      </span>
                    )}
                  </button>

                  {!submitting && currentQuestion.type !== "long_text" && (
                    <span
                      className="hidden text-xs sm:inline"
                      style={{ color: mutedInk }}
                    >
                      press{" "}
                      <strong className="font-mono rounded-[2px] border border-current/20 px-1.5 py-0.5 text-[11px]">
                        Enter ↵
                      </strong>
                    </span>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Bottom Navigation Controls */}
      <footer className="relative z-20 flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <div className="inline-flex items-center gap-1.5 text-xs" style={{ color: mutedInk }}>
          <FormFlowMark
            size="xs"
            variant="glyph"
            surface="auto"
            className="h-3.5 w-3.5"
          />
          <span>
            Powered by <strong style={{ color: ink }}>FormFlow</strong>
          </span>
        </div>

        {!completed && !onWelcome && totalQuestions > 0 && (
          <div className="flex items-center overflow-hidden rounded-[4px] border border-current/20 bg-black/5">
            <button
              type="button"
              onClick={handlePrev}
              disabled={(historyStack.length <= 1 && !welcomeEnabled) || submitting}
              aria-label="Previous question"
              title="Previous question (Arrow Up)"
              style={{ color: ink }}
              className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center border-r border-current/15 transition hover:bg-black/10 disabled:opacity-35"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={submitting}
              aria-label="Next question"
              title="Next question (Arrow Down)"
              style={{ color: ink }}
              className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center transition hover:bg-black/10 disabled:opacity-35"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}

export type { PublicForm };
