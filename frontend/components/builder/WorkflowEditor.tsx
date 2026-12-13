"use client";

import React, { useState } from "react";
import { ArrowRight, GitBranch, Plus, Trash2 } from "lucide-react";
import { QuestionTypeBadge } from "@/components/common/QuestionTypeBadge";
import type {
  LogicActionType,
  LogicOperator,
  LogicRule,
  Question,
} from "@/types/form";

interface WorkflowEditorProps {
  questions: Question[];
  logicRules: LogicRule[];
  onAddRule: (payload: {
    source_question_id: string;
    condition_operator: LogicOperator;
    condition_value?: unknown;
    action_type: LogicActionType;
    target_question_id?: string | null;
    target_url?: string | null;
  }) => Promise<void>;
  onDeleteRule: (ruleId: string) => Promise<void>;
}

const OPERATORS: Array<{ value: LogicOperator; label: string; needsValue: boolean }> = [
  { value: "equals", label: "is equal to", needsValue: true },
  { value: "not_equals", label: "is not equal to", needsValue: true },
  { value: "contains", label: "contains", needsValue: true },
  { value: "greater_than", label: "is greater than", needsValue: true },
  { value: "less_than", label: "is less than", needsValue: true },
  { value: "is_answered", label: "is answered", needsValue: false },
  { value: "is_empty", label: "is empty", needsValue: false },
];

export function WorkflowEditor({
  questions,
  logicRules,
  onAddRule,
  onDeleteRule,
}: WorkflowEditorProps) {
  const ordered = [...questions].sort((a, b) => a.position - b.position);
  const [sourceId, setSourceId] = useState(ordered[0]?.id || "");
  const [operator, setOperator] = useState<LogicOperator>("equals");
  const [conditionValue, setConditionValue] = useState("");
  const [actionType, setActionType] = useState<LogicActionType>("jump_to_question");
  const [targetId, setTargetId] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedSource = ordered.find((q) => q.id === sourceId) || ordered[0];
  const sourceIdx = selectedSource
    ? ordered.findIndex((q) => q.id === selectedSource.id)
    : -1;
  const forwardTargets = ordered.filter((_, idx) => idx > sourceIdx);
  const opMeta = OPERATORS.find((o) => o.value === operator);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSource) return;
    try {
      setSaving(true);
      await onAddRule({
        source_question_id: selectedSource.id,
        condition_operator: operator,
        condition_value: opMeta?.needsValue ? conditionValue : null,
        action_type: actionType,
        target_question_id:
          actionType === "jump_to_question"
            ? targetId || forwardTargets[0]?.id || null
            : null,
        target_url: actionType === "redirect_url" ? targetUrl.trim() : null,
      });
      setConditionValue("");
      setTargetUrl("");
    } finally {
      setSaving(false);
    }
  };

  if (ordered.length < 2) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="max-w-md rounded-2xl border border-white/[0.1] bg-[#0D1020] p-8 text-center">
          <GitBranch className="mx-auto h-8 w-8 text-[#94A3B8]" />
          <h2 className="mt-3 text-base font-semibold text-[#F8FAFC]">
            Add at least 2 questions to build logic branches
          </h2>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Conditional jumps let respondents skip irrelevant questions or jump
            directly to an ending based on their answers.
          </p>
        </div>
      </div>
    );
  }

  const questionMap = new Map(ordered.map((q, i) => [q.id, { q, idx: i }]));

  return (
    <div className="flex-1 overflow-y-auto bg-[#080A16] p-6">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Visual Flow Diagram */}
        <div className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#F8FAFC]">
                Visual Question Flow
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Forward-only branching prevents infinite loops automatically.
              </p>
            </div>
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-[#CBD5E1] ring-1 ring-[#E5E5E3]">
              {logicRules.length} {logicRules.length === 1 ? "rule" : "rules"}
            </span>
          </div>

          <div className="space-y-2.5">
            {ordered.map((q, idx) => {
              const qRules = logicRules.filter(
                (r) => r.source_question_id === q.id
              );
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-white/[0.1] bg-[#0D1020] p-4 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <QuestionTypeBadge type={q.type} number={idx + 1} />
                      <span className="truncate text-sm font-medium text-[#F8FAFC]">
                        {q.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs text-[#94A3B8]">
                      {qRules.length > 0
                        ? `${qRules.length} branch${qRules.length > 1 ? "es" : ""}`
                        : idx < ordered.length - 1
                        ? `Default → Q${idx + 2}`
                        : "Default → Ending"}
                    </span>
                  </div>

                  {qRules.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-white/[0.07] pt-3">
                      {qRules.map((rule) => {
                        const targetInfo = rule.target_question_id
                          ? questionMap.get(rule.target_question_id)
                          : null;
                        return (
                          <div
                            key={rule.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-[#080A16] px-3 py-2 text-xs"
                          >
                            <div className="flex flex-wrap items-center gap-1.5 text-[#F8FAFC]">
                              <span className="font-semibold text-[#38BDF8]">IF</span>
                              <span>
                                {
                                  OPERATORS.find(
                                    (o) => o.value === rule.condition_operator
                                  )?.label
                                }
                              </span>
                              {rule.condition_value !== null &&
                                rule.condition_value !== undefined &&
                                rule.condition_value !== "" && (
                                  <code className="rounded bg-[#0D1020] px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-[#E5E5E3]">
                                    {String(rule.condition_value)}
                                  </code>
                                )}
                              <ArrowRight className="h-3.5 w-3.5 text-[#94A3B8]" />
                              <span className="font-semibold text-emerald-300">
                                {rule.action_type === "skip_to_end"
                                  ? "Skip to Thank You screen"
                                  : rule.action_type === "redirect_url"
                                  ? `Redirect to ${rule.target_url}`
                                  : targetInfo
                                  ? `Jump to Q${targetInfo.idx + 1}: ${targetInfo.q.title}`
                                  : "Jump to question"}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void onDeleteRule(rule.id)}
                              aria-label="Delete logic rule"
                              className="rounded p-1 text-[#94A3B8] hover:bg-rose-500/15 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Rule Builder */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleCreate}
            className="sticky top-4 space-y-4 rounded-2xl border border-white/[0.1] bg-[#0D1020] p-5 shadow-2xs"
          >
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[#38BDF8]" />
              <h3 className="text-sm font-semibold text-[#F8FAFC]">
                Add Conditional Rule
              </h3>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                When question
              </label>
              <select
                value={selectedSource?.id || ""}
                onChange={(e) => {
                  const nextSrcId = e.target.value;
                  setSourceId(nextSrcId);
                  setTargetId("");
                  const nextIdx = ordered.findIndex((q) => q.id === nextSrcId);
                  const hasNextForward = nextIdx !== -1 && nextIdx < ordered.length - 1;
                  if (!hasNextForward && actionType === "jump_to_question") {
                    setActionType("skip_to_end");
                  }
                }}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0D1020] px-3 py-2 text-sm"
              >
                {ordered.map((q, idx) => (
                  <option key={q.id} value={q.id}>
                    Q{idx + 1}: {q.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                Condition
              </label>
              <select
                value={operator}
                onChange={(e) => setOperator(e.target.value as LogicOperator)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0D1020] px-3 py-2 text-sm"
              >
                {OPERATORS.map((op) => (
                  <option key={op.value} value={op.value}>
                    {op.label}
                  </option>
                ))}
              </select>
            </div>

            {opMeta?.needsValue && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                  Value
                </label>
                {selectedSource && selectedSource.options.length > 0 ? (
                  <select
                    value={conditionValue}
                    onChange={(e) => setConditionValue(e.target.value)}
                    required
                    className="w-full rounded-lg border border-white/[0.1] bg-[#0D1020] px-3 py-2 text-sm"
                  >
                    <option value="">Choose option...</option>
                    {selectedSource.options.map((opt) => (
                      <option key={opt.id} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : selectedSource?.type === "yes_no" ? (
                  <select
                    value={conditionValue}
                    onChange={(e) => setConditionValue(e.target.value)}
                    required
                    className="w-full rounded-lg border border-white/[0.1] bg-[#0D1020] px-3 py-2 text-sm"
                  >
                    <option value="">Choose Yes or No...</option>
                    <option value="yes">Yes</option>
                    <option value="no">No</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={conditionValue}
                    onChange={(e) => setConditionValue(e.target.value)}
                    placeholder="Enter comparison value..."
                    className="w-full rounded-lg border border-white/[0.1] px-3 py-2 text-sm"
                  />
                )}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                Then perform action
              </label>
              <select
                value={actionType}
                onChange={(e) => setActionType(e.target.value as LogicActionType)}
                className="w-full rounded-lg border border-white/[0.1] bg-[#0D1020] px-3 py-2 text-sm"
              >
                {forwardTargets.length > 0 && (
                  <option value="jump_to_question">Jump to question</option>
                )}
                <option value="skip_to_end">Skip to Thank You screen</option>
                <option value="redirect_url">Redirect to URL</option>
              </select>
            </div>

            {actionType === "jump_to_question" && forwardTargets.length > 0 && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                  Destination question
                </label>
                <select
                  value={targetId || forwardTargets[0]?.id || ""}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0D1020] px-3 py-2 text-sm"
                >
                  {forwardTargets.map((q) => {
                    const globalIdx = ordered.findIndex((x) => x.id === q.id);
                    return (
                      <option key={q.id} value={q.id}>
                        Q{globalIdx + 1}: {q.title}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            {actionType === "redirect_url" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                  Destination URL
                </label>
                <input
                  type="url"
                  required
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://example.com/offer"
                  className="w-full rounded-lg border border-white/[0.1] px-3 py-2 text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white transition hover:brightness-110 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{saving ? "Adding rule..." : "Add logic rule"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
