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
      <div className="bg-cosmos flex flex-1 items-center justify-center p-8">
        <div className="max-w-md rounded-[6px] border border-white/[0.12] bg-[#0F0F13] p-8 text-center">
          <GitBranch className="mx-auto h-7 w-7 text-[#2B59FF]" />
          <h2 className="font-display mt-3 text-base font-semibold text-[#F4F3EE]">
            Add at least 2 questions to build logic branches
          </h2>
          <p className="mt-1.5 text-sm text-[#8E9099]">
            Conditional jumps let respondents skip irrelevant questions or jump
            directly to an ending based on their answers.
          </p>
        </div>
      </div>
    );
  }

  const questionMap = new Map(ordered.map((q, i) => [q.id, { q, idx: i }]));

  return (
    <div className="bg-cosmos flex-1 overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Connected Architectural Flow Map */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-[#F4F3EE]">
                Visual Question Flow
              </h2>
              <p className="text-xs text-[#8E9099]">
                Forward-only branching prevents infinite loops automatically.
              </p>
            </div>
            <span className="font-mono-tech rounded-[3px] border border-white/[0.12] bg-[#0F0F13] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1]">
              {logicRules.length} {logicRules.length === 1 ? "rule" : "rules"}
            </span>
          </div>

          <div className="relative space-y-0">
            {ordered.map((q, idx) => {
              const qRules = logicRules.filter(
                (r) => r.source_question_id === q.id
              );
              const isLast = idx === ordered.length - 1;
              return (
                <div key={q.id} className="relative flex flex-col">
                  <div
                    onClick={() => {
                      setSourceId(q.id);
                      setTargetId("");
                      const nextIdx = ordered.findIndex((x) => x.id === q.id);
                      const hasNextForward =
                        nextIdx !== -1 && nextIdx < ordered.length - 1;
                      if (!hasNextForward && actionType === "jump_to_question") {
                        setActionType("skip_to_end");
                      }
                    }}
                    className={`cursor-pointer rounded-[6px] border p-4 transition ${
                      selectedSource?.id === q.id
                        ? "border-[#D4FF00]/70 bg-[#15151B]"
                        : "border-white/[0.12] bg-[#0F0F13] hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <QuestionTypeBadge type={q.type} number={idx + 1} />
                        <span className="font-display truncate text-sm font-medium text-[#F4F3EE]">
                          {q.title}
                        </span>
                      </div>
                      <span className="font-mono-tech shrink-0 text-[10px] uppercase tracking-wider text-[#8E9099]">
                        {qRules.length > 0
                          ? `${qRules.length} branch${qRules.length > 1 ? "es" : ""}`
                          : !isLast
                          ? `NEXT → Q${idx + 2}`
                          : "NEXT → ENDING"}
                      </span>
                    </div>

                    {qRules.length > 0 && (
                      <div className="mt-3 space-y-2 border-t border-white/[0.08] pt-3">
                        {qRules.map((rule) => {
                          const targetInfo = rule.target_question_id
                            ? questionMap.get(rule.target_question_id)
                            : null;
                          return (
                            <div
                              key={rule.id}
                              className="flex items-center justify-between gap-2 rounded-[4px] border border-[#2B59FF]/30 bg-[#08080A] px-3 py-2 text-xs"
                            >
                              <div className="flex flex-wrap items-center gap-1.5 text-[#F4F3EE]">
                                <span className="font-mono-tech font-semibold text-[#D4FF00]">IF</span>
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
                                    <code className="rounded-[2px] border border-white/15 bg-[#0F0F13] px-1.5 py-0.5 font-mono text-[11px] text-[#F4F3EE]">
                                      {String(rule.condition_value)}
                                    </code>
                                  )}
                                <ArrowRight className="h-3.5 w-3.5 text-[#8E9099]" />
                                <span className="font-semibold text-[#00C47D]">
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
                                className="rounded p-1 text-[#8E9099] hover:bg-[#FF3D00]/15 hover:text-[#FF6B47]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {!isLast && (
                    <div className="ml-6 flex h-5 items-center">
                      <div className="h-full w-[1px] bg-white/[0.16]" />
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
            className="lg:sticky lg:top-4 space-y-4 rounded-[6px] border border-white/[0.12] bg-[#0F0F13] p-4 sm:p-5"
          >
            <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
              <GitBranch className="h-4 w-4 text-[#D4FF00]" />
              <h3 className="font-display text-sm font-semibold text-[#F4F3EE]">
                Add Conditional Rule
              </h3>
            </div>

            <div>
              <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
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
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
              >
                {ordered.map((q, idx) => (
                  <option key={q.id} value={q.id}>
                    Q{idx + 1}: {q.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                Condition
              </label>
              <select
                value={operator}
                onChange={(e) => setOperator(e.target.value as LogicOperator)}
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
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
                <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                  Value
                </label>
                {selectedSource && selectedSource.options.length > 0 ? (
                  <select
                    value={conditionValue}
                    onChange={(e) => setConditionValue(e.target.value)}
                    required
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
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
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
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
                    className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                  />
                )}
              </div>
            )}

            <div>
              <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                Then perform action
              </label>
              <select
                value={actionType}
                onChange={(e) => setActionType(e.target.value as LogicActionType)}
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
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
                <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                  Destination question
                </label>
                <select
                  value={targetId || forwardTargets[0]?.id || ""}
                  onChange={(e) => setTargetId(e.target.value)}
                  className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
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
                <label className="font-mono-tech mb-1.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                  Destination URL
                </label>
                <input
                  type="url"
                  required
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://example.com/offer"
                  className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-1.5 rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#08080A] transition hover:bg-[#D4FF00] disabled:opacity-50"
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
