"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  GitBranch,
  MessageSquare,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { QUESTION_TYPES } from "@/lib/questionTypes";
import type {
  FormComment,
  FormDetail,
  Question,
  QuestionOption,
  QuestionSettings,
  QuestionType,
  WelcomeScreenConfig,
} from "@/types/form";

const OPTION_TYPES = new Set<QuestionType>([
  "multiple_choice",
  "dropdown",
  "checkbox",
  "picture_choice",
  "ranking",
]);

interface BuilderRightPanelProps {
  form: FormDetail;
  selectedQuestion: Question | null;
  selectedWelcome: boolean;
  selectedEnding: boolean;
  onChangeQuestion: (patch: Partial<Question>) => void;
  onChangeQuestionType: (newType: QuestionType) => void;
  onChangeWelcome: (patch: Partial<WelcomeScreenConfig>) => void;
  onChangeThankYou: (message: string) => void;
  onChangeRedirectUrl?: (url: string | null) => void;
  onOpenWorkflow?: () => void;
  onAddComment?: (content: string, questionId?: string | null) => void;
  onToggleComment?: (commentId: string) => void;
  onDeleteComment?: (commentId: string) => void;
  onDuplicateQuestion: (question: Question) => void;
  onDeleteQuestion: (question: Question) => void;
}

export function BuilderRightPanel({
  form,
  selectedQuestion,
  selectedWelcome,
  selectedEnding,
  onChangeQuestion,
  onChangeQuestionType,
  onChangeWelcome,
  onChangeThankYou,
  onChangeRedirectUrl,
  onOpenWorkflow,
  onAddComment,
  onToggleComment,
  onDeleteComment,
  onDuplicateQuestion,
  onDeleteQuestion,
}: BuilderRightPanelProps) {
  const [commentText, setCommentText] = useState("");

  if (selectedWelcome) {
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-[#E5E5E3] bg-white">
        <div className="border-b border-[#E5E5E3] px-4 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#737373]">
            Welcome screen
          </h2>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#191919]">Show welcome</p>
              <p className="text-xs text-[#737373]">
                Greet respondents before Q1
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(form.welcome_screen?.enabled)}
              onClick={() =>
                onChangeWelcome({ enabled: !form.welcome_screen?.enabled })
              }
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                form.welcome_screen?.enabled ? "bg-[#191919]" : "bg-[#D4D4D1]"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                  form.welcome_screen?.enabled
                    ? "translate-x-4"
                    : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#5E5E5E]">
              Start button label
            </label>
            <input
              type="text"
              maxLength={40}
              value={form.welcome_screen?.button_text || "Start"}
              onChange={(e) =>
                onChangeWelcome({ button_text: e.target.value })
              }
              className="w-full rounded-lg border border-[#E5E5E3] px-3 py-1.5 text-sm text-[#191919] outline-none focus:border-[#191919]"
            />
          </div>
        </div>
      </aside>
    );
  }

  if (selectedEnding) {
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-[#E5E5E3] bg-white">
        <div className="border-b border-[#E5E5E3] px-4 py-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#737373]">
            Ending settings
          </h2>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div>
            <label
              htmlFor="ending-thank-you-msg"
              className="mb-1.5 block text-xs font-medium text-[#5E5E5E]"
            >
              Thank-you message
            </label>
            <textarea
              id="ending-thank-you-msg"
              rows={4}
              value={form.thank_you_message}
              onChange={(e) => onChangeThankYou(e.target.value)}
              className="w-full rounded-lg border border-[#E5E5E3] bg-white px-3 py-2 text-sm text-[#191919] outline-none transition focus:border-[#191919]"
            />
          </div>
          {onChangeRedirectUrl && (
            <div>
              <label
                htmlFor="ending-redirect-url"
                className="mb-1.5 block text-xs font-medium text-[#5E5E5E]"
              >
                Redirect URL after submit (optional)
              </label>
              <input
                id="ending-redirect-url"
                type="url"
                value={form.settings?.redirect_url || ""}
                onChange={(e) =>
                  onChangeRedirectUrl(e.target.value.trim() || null)
                }
                placeholder="https://yoursite.com/thanks"
                className="w-full rounded-lg border border-[#E5E5E3] px-3 py-1.5 text-sm text-[#191919] outline-none focus:border-[#191919]"
              />
            </div>
          )}
        </div>
      </aside>
    );
  }

  if (!selectedQuestion) {
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-[#E5E5E3] bg-white p-4">
        <p className="text-xs text-[#737373]">
          Select a question on the left to configure its type, validation, and
          options.
        </p>
      </aside>
    );
  }

  const settings = selectedQuestion.settings || {};

  const updateSettings = (patch: Partial<QuestionSettings>) => {
    onChangeQuestion({
      settings: {
        ...settings,
        ...patch,
      },
    });
  };

  const handleAddOption = () => {
    const nextIdx = selectedQuestion.options.length;
    const newOption: QuestionOption = {
      id: `temp-${Date.now()}-${nextIdx}`,
      question_id: selectedQuestion.id,
      label: `Option ${nextIdx + 1}`,
      value: `option_${nextIdx + 1}_${Date.now().toString(36)}`,
      position: nextIdx,
    };
    onChangeQuestion({
      options: [...selectedQuestion.options, newOption],
    });
  };

  const handleUpdateOptionLabel = (optionId: string, label: string) => {
    onChangeQuestion({
      options: selectedQuestion.options.map((opt) =>
        opt.id === optionId ? { ...opt, label } : opt
      ),
    });
  };

  const handleDeleteOption = (optionId: string) => {
    if (selectedQuestion.options.length <= 1) return;
    const filtered = selectedQuestion.options
      .filter((opt) => opt.id !== optionId)
      .map((opt, idx) => ({ ...opt, position: idx }));
    onChangeQuestion({ options: filtered });
  };

  const isText =
    selectedQuestion.type === "short_text" ||
    selectedQuestion.type === "long_text";
  const isChoice = OPTION_TYPES.has(selectedQuestion.type);
  const hasPlaceholder = [
    "email",
    "phone",
    "website",
    "dropdown",
  ].includes(selectedQuestion.type);

  const rulesForQuestion = (form.logic_rules || []).filter(
    (r) => r.source_question_id === selectedQuestion.id
  );
  const commentsForQuestion: FormComment[] = (form.comments || []).filter(
    (c) => !c.question_id || c.question_id === selectedQuestion.id
  );

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-l border-[#E5E5E3] bg-white">
      <div className="border-b border-[#E5E5E3] px-4 py-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#737373]">
          Question
        </h2>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* Question Type */}
        <div>
          <label
            htmlFor="inspector-question-type"
            className="mb-1.5 block text-xs font-medium text-[#5E5E5E]"
          >
            Type
          </label>
          <select
            id="inspector-question-type"
            value={selectedQuestion.type}
            onChange={(e) =>
              onChangeQuestionType(e.target.value as QuestionType)
            }
            className="w-full rounded-lg border border-[#E5E5E3] bg-white px-3 py-2 text-sm text-[#191919] outline-none transition focus:border-[#191919]"
          >
            {QUESTION_TYPES.map((qt) => (
              <option key={qt.type} value={qt.type}>
                {qt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Page assignment when multi-page */}
        {(form.pages || []).length > 1 && (
          <div>
            <label
              htmlFor="inspector-question-page"
              className="mb-1.5 block text-xs font-medium text-[#5E5E5E]"
            >
              Page
            </label>
            <select
              id="inspector-question-page"
              value={selectedQuestion.page_id || form.pages[0]?.id || ""}
              onChange={(e) => onChangeQuestion({ page_id: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-sm text-[#191919] outline-none focus:border-[#191919]"
            >
              {form.pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Required toggle */}
        {selectedQuestion.type !== "statement" && (
          <div className="flex items-center justify-between border-t border-[#F0F0EE] pt-4">
            <div>
              <p className="text-sm font-medium text-[#191919]">Required</p>
              <p className="text-xs text-[#737373]">
                Respondent must answer to continue
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={selectedQuestion.required}
              aria-label="Required question"
              onClick={() =>
                onChangeQuestion({ required: !selectedQuestion.required })
              }
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                selectedQuestion.required ? "bg-[#191919]" : "bg-[#D4D4D1]"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                  selectedQuestion.required ? "translate-x-4" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        )}

        {/* Description / Help Text */}
        <div className="border-t border-[#F0F0EE] pt-4">
          <label
            htmlFor="inspector-description"
            className="mb-1.5 block text-xs font-medium text-[#5E5E5E]"
          >
            Description / help text
          </label>
          <textarea
            id="inspector-description"
            rows={2}
            value={selectedQuestion.description ?? ""}
            onChange={(e) =>
              onChangeQuestion({ description: e.target.value || null })
            }
            placeholder="Add extra context for respondents..."
            className="w-full resize-none rounded-lg border border-[#E5E5E3] bg-white px-3 py-2 text-sm text-[#191919] outline-none transition placeholder:text-[#A3A3A3] focus:border-[#191919]"
          />
        </div>

        {/* Type-specific settings */}
        {isText && (
          <div className="space-y-3 border-t border-[#F0F0EE] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C8C8C]">
              Text settings
            </h3>
            <div>
              <label
                htmlFor="inspector-placeholder"
                className="mb-1 block text-xs font-medium text-[#5E5E5E]"
              >
                Placeholder
              </label>
              <input
                id="inspector-placeholder"
                type="text"
                value={(settings.placeholder as string) ?? ""}
                onChange={(e) =>
                  updateSettings({ placeholder: e.target.value })
                }
                className="w-full rounded-lg border border-[#E5E5E3] px-3 py-1.5 text-sm text-[#191919] outline-none focus:border-[#191919]"
              />
            </div>
            <div>
              <label
                htmlFor="inspector-max-length"
                className="mb-1 block text-xs font-medium text-[#5E5E5E]"
              >
                Max characters
              </label>
              <input
                id="inspector-max-length"
                type="number"
                min={1}
                max={10000}
                value={
                  typeof settings.max_length === "number"
                    ? settings.max_length
                    : ""
                }
                onChange={(e) => {
                  const val = e.target.value;
                  updateSettings({
                    max_length: val === "" ? null : Math.max(1, Number(val)),
                  });
                }}
                placeholder="No limit"
                className="w-full rounded-lg border border-[#E5E5E3] px-3 py-1.5 text-sm text-[#191919] outline-none focus:border-[#191919]"
              />
            </div>
          </div>
        )}

        {hasPlaceholder && (
          <div className="space-y-3 border-t border-[#F0F0EE] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C8C8C]">
              Input placeholder
            </h3>
            <input
              type="text"
              value={(settings.placeholder as string) ?? ""}
              onChange={(e) => updateSettings({ placeholder: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E3] px-3 py-1.5 text-sm text-[#191919] outline-none focus:border-[#191919]"
            />
          </div>
        )}

        {selectedQuestion.type === "number" && (
          <div className="space-y-3 border-t border-[#F0F0EE] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C8C8C]">
              Number validation
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="inspector-min-val"
                  className="mb-1 block text-xs font-medium text-[#5E5E5E]"
                >
                  Min value
                </label>
                <input
                  id="inspector-min-val"
                  type="number"
                  value={
                    typeof settings.min_value === "number"
                      ? settings.min_value
                      : ""
                  }
                  onChange={(e) =>
                    updateSettings({
                      min_value:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  placeholder="Any"
                  className="w-full rounded-lg border border-[#E5E5E3] px-2.5 py-1.5 text-sm text-[#191919] outline-none focus:border-[#191919]"
                />
              </div>
              <div>
                <label
                  htmlFor="inspector-max-val"
                  className="mb-1 block text-xs font-medium text-[#5E5E5E]"
                >
                  Max value
                </label>
                <input
                  id="inspector-max-val"
                  type="number"
                  value={
                    typeof settings.max_value === "number"
                      ? settings.max_value
                      : ""
                  }
                  onChange={(e) =>
                    updateSettings({
                      max_value:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  placeholder="Any"
                  className="w-full rounded-lg border border-[#E5E5E3] px-2.5 py-1.5 text-sm text-[#191919] outline-none focus:border-[#191919]"
                />
              </div>
            </div>
          </div>
        )}

        {selectedQuestion.type === "date" && (
          <div className="space-y-3 border-t border-[#F0F0EE] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C8C8C]">
              Date bounds
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs text-[#5E5E5E]">Min date</label>
                <input
                  type="date"
                  value={(settings.min_date as string) || ""}
                  onChange={(e) =>
                    updateSettings({ min_date: e.target.value || null })
                  }
                  className="w-full rounded-lg border border-[#E5E5E3] px-2 py-1 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#5E5E5E]">Max date</label>
                <input
                  type="date"
                  value={(settings.max_date as string) || ""}
                  onChange={(e) =>
                    updateSettings({ max_date: e.target.value || null })
                  }
                  className="w-full rounded-lg border border-[#E5E5E3] px-2 py-1 text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {isChoice && (
          <div className="space-y-3 border-t border-[#F0F0EE] pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C8C8C]">
                Options
              </h3>
              <button
                type="button"
                onClick={handleAddOption}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#0445AF] transition hover:bg-blue-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>

            <div className="space-y-2">
              {selectedQuestion.options.map((opt, idx) => (
                <div key={opt.id} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={opt.label}
                    onChange={(e) =>
                      handleUpdateOptionLabel(opt.id, e.target.value)
                    }
                    aria-label={`Option ${idx + 1}`}
                    className="min-w-0 flex-1 rounded-lg border border-[#E5E5E3] px-2.5 py-1.5 text-sm text-[#191919] outline-none focus:border-[#191919]"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeleteOption(opt.id)}
                    disabled={selectedQuestion.options.length <= 1}
                    aria-label={`Delete option ${idx + 1}`}
                    className="rounded-md p-1.5 text-[#8C8C8C] transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {selectedQuestion.type === "yes_no" && (
          <div className="space-y-3 border-t border-[#F0F0EE] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C8C8C]">
              Button labels
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={(settings.yes_label as string) ?? "Yes"}
                onChange={(e) => updateSettings({ yes_label: e.target.value })}
                aria-label="Yes option label"
                className="w-full rounded-lg border border-[#E5E5E3] px-2.5 py-1.5 text-sm"
              />
              <input
                type="text"
                value={(settings.no_label as string) ?? "No"}
                onChange={(e) => updateSettings({ no_label: e.target.value })}
                aria-label="No option label"
                className="w-full rounded-lg border border-[#E5E5E3] px-2.5 py-1.5 text-sm"
              />
            </div>
          </div>
        )}

        {selectedQuestion.type === "legal" && (
          <div className="space-y-2 border-t border-[#F0F0EE] pt-4">
            <label className="block text-xs font-medium text-[#5E5E5E]">
              Consent statement
            </label>
            <textarea
              rows={3}
              value={
                (settings.consent_text as string) ??
                "I accept the terms and privacy policy."
              }
              onChange={(e) => updateSettings({ consent_text: e.target.value })}
              className="w-full resize-none rounded-lg border border-[#E5E5E3] px-3 py-2 text-xs text-[#191919]"
            />
          </div>
        )}

        {selectedQuestion.type === "statement" && (
          <div className="space-y-2 border-t border-[#F0F0EE] pt-4">
            <label className="block text-xs font-medium text-[#5E5E5E]">
              Button label
            </label>
            <input
              type="text"
              value={(settings.button_text as string) ?? "Continue"}
              onChange={(e) => updateSettings({ button_text: e.target.value })}
              className="w-full rounded-lg border border-[#E5E5E3] px-3 py-1.5 text-sm"
            />
          </div>
        )}

        {selectedQuestion.type === "rating" && (
          <div className="space-y-3 border-t border-[#F0F0EE] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C8C8C]">
              Rating scale
            </h3>
            <select
              aria-label="Rating steps"
              value={
                typeof settings.rating_scale === "number"
                  ? settings.rating_scale
                  : 5
              }
              onChange={(e) =>
                updateSettings({ rating_scale: Number(e.target.value) })
              }
              className="w-full rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-sm"
            >
              {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>
                  {n} steps
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              {(["star", "number"] as const).map((shapeOption) => (
                <button
                  key={shapeOption}
                  type="button"
                  onClick={() => updateSettings({ shape: shapeOption })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition ${
                    (settings.shape ?? "star") === shapeOption
                      ? "border-[#191919] bg-[#191919] text-white"
                      : "border-[#E5E5E3] bg-white text-[#5E5E5E]"
                  }`}
                >
                  {shapeOption}
                </button>
              ))}
            </div>
          </div>
        )}

        {(selectedQuestion.type === "opinion_scale" ||
          selectedQuestion.type === "nps") && (
          <div className="space-y-3 border-t border-[#F0F0EE] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C8C8C]">
              Scale labels
            </h3>
            <input
              type="text"
              value={(settings.left_label as string) ?? "Not likely"}
              onChange={(e) => updateSettings({ left_label: e.target.value })}
              placeholder="Left label"
              className="w-full rounded-lg border border-[#E5E5E3] px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              value={(settings.right_label as string) ?? "Extremely likely"}
              onChange={(e) => updateSettings({ right_label: e.target.value })}
              placeholder="Right label"
              className="w-full rounded-lg border border-[#E5E5E3] px-3 py-1.5 text-xs"
            />
          </div>
        )}

        {selectedQuestion.type === "matrix" && (
          <div className="space-y-3 border-t border-[#F0F0EE] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8C8C8C]">
              Matrix rows &amp; columns
            </h3>
            <div>
              <label className="mb-1 block text-xs text-[#5E5E5E]">
                Rows (one per line)
              </label>
              <textarea
                rows={3}
                value={(settings.rows || ["Ease of use", "Reliability"]).join("\n")}
                onChange={(e) =>
                  updateSettings({
                    rows: e.target.value.split("\n"),
                  })
                }
                className="w-full rounded-lg border border-[#E5E5E3] p-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#5E5E5E]">
                Columns (comma-separated)
              </label>
              <input
                type="text"
                value={(settings.columns || ["Poor", "Fair", "Good", "Great"]).join(
                  ", "
                )}
                onChange={(e) =>
                  updateSettings({
                    columns: e.target.value.split(",").map((s) => s.trim()),
                  })
                }
                className="w-full rounded-lg border border-[#E5E5E3] px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>
        )}

        {/* Active Logic shortcut */}
        <div className="border-t border-[#F0F0EE] pt-4">
          <button
            type="button"
            onClick={onOpenWorkflow}
            className="flex w-full items-center justify-between rounded-lg border border-[#E5E5E3] bg-[#FAFAFA] px-3 py-2.5 text-left transition hover:border-[#191919]"
          >
            <div className="flex items-center gap-2 text-xs text-[#191919]">
              <GitBranch className="h-3.5 w-3.5 text-[#0445AF]" />
              <span className="font-medium">Logic rules</span>
            </div>
            <span className="rounded bg-[#EDEDEC] px-1.5 py-0.5 text-[10px] font-semibold text-[#191919]">
              {rulesForQuestion.length} active
            </span>
          </button>
        </div>

        {/* Collaboration Comments */}
        {onAddComment && (
          <div className="space-y-2.5 border-t border-[#F0F0EE] pt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8C8C8C]">
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Notes &amp; comments</span>
            </div>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && commentText.trim()) {
                    onAddComment(commentText.trim(), selectedQuestion.id);
                    setCommentText("");
                  }
                }}
                placeholder="Leave a review note..."
                className="min-w-0 flex-1 rounded-lg border border-[#E5E5E3] px-2.5 py-1.5 text-xs outline-none focus:border-[#191919]"
              />
              <button
                type="button"
                onClick={() => {
                  if (commentText.trim()) {
                    onAddComment(commentText.trim(), selectedQuestion.id);
                    setCommentText("");
                  }
                }}
                aria-label="Post comment"
                className="rounded-lg bg-[#191919] px-2.5 py-1.5 text-white hover:bg-[#333333]"
              >
                <Send className="h-3 w-3" />
              </button>
            </div>
            {commentsForQuestion.length > 0 && (
              <div className="space-y-1.5">
                {commentsForQuestion.slice(0, 4).map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-lg border border-[#E5E5E3] p-2 text-xs ${
                      c.resolved ? "bg-[#FAFAFA] opacity-60" : "bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-[#191919]">
                        {c.author_name}
                      </span>
                      <div className="flex items-center gap-1">
                        {onToggleComment && (
                          <button
                            type="button"
                            onClick={() => onToggleComment(c.id)}
                            title={c.resolved ? "Reopen" : "Resolve"}
                            className="rounded p-0.5 text-emerald-600 hover:bg-emerald-50"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                        )}
                        {onDeleteComment && (
                          <button
                            type="button"
                            onClick={() => onDeleteComment(c.id)}
                            title="Delete note"
                            className="rounded p-0.5 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 text-[#5E5E5E]">{c.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Quick Actions */}
      <div className="flex items-center gap-2 border-t border-[#E5E5E3] p-3">
        <button
          type="button"
          onClick={() => onDuplicateQuestion(selectedQuestion)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E5E5E3] bg-white px-3 py-1.5 text-xs font-medium text-[#191919] transition hover:bg-[#F3F3F2]"
        >
          <Copy className="h-3.5 w-3.5" />
          <span>Duplicate</span>
        </button>
        <button
          type="button"
          onClick={() => onDeleteQuestion(selectedQuestion)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>Delete</span>
        </button>
      </div>
    </aside>
  );
}
