"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  Check,
  Eye,
  Globe,
  Loader2,
  Palette,
  Plug,
  Plus,
  RefreshCw,
  Settings2,
  Share2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { FormFlowMark } from "@/components/common/FormFlowLogo";
import { useToast } from "@/components/common/ToastProvider";
import { AddContentModal } from "@/components/builder/AddContentModal";
import { BuilderCanvas } from "@/components/builder/BuilderCanvas";
import { BuilderLeftPanel } from "@/components/builder/BuilderLeftPanel";
import { BuilderRightPanel } from "@/components/builder/BuilderRightPanel";
import { DesignModal } from "@/components/builder/DesignModal";
import { FormSettingsModal } from "@/components/builder/FormSettingsModal";
import { ShareModal } from "@/components/builder/ShareModal";
import { WorkflowEditor } from "@/components/builder/WorkflowEditor";
import { ConversationalFormPlayer } from "@/components/respondent/ConversationalFormPlayer";
import { extractErrorMessage } from "@/lib/api";
import { QUESTION_TYPE_MAP } from "@/lib/questionTypes";
import { formsService } from "@/services/formsService";
import { platformService } from "@/services/platformService";
import type {
  FormDetail,
  FormSettingsConfig,
  Integration,
  LogicActionType,
  LogicOperator,
  Question,
  QuestionType,
  ThemeConfig,
  WelcomeScreenConfig,
} from "@/types/form";

type BuilderTab = "content" | "workflow" | "connect";

interface FormBuilderClientProps {
  formId: string;
}

const OPTION_TYPES = new Set<QuestionType>([
  "multiple_choice",
  "dropdown",
  "checkbox",
  "picture_choice",
  "ranking",
]);

export function FormBuilderClient({ formId }: FormBuilderClientProps) {
  const { showToast } = useToast();

  const [form, setForm] = useState<FormDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [integrations, setIntegrations] = useState<Integration[]>([]);

  const [activeTab, setActiveTab] = useState<BuilderTab>("content");
  const [mobilePane, setMobilePane] = useState<"outline" | "canvas" | "inspector">("canvas");
  const [selectedId, setSelectedId] = useState<string | "welcome" | "ending" | null>(
    null
  );
  const [savingState, setSavingState] = useState<"saved" | "saving" | "error">(
    "saved"
  );
  const [targetPageId, setTargetPageId] = useState<string | undefined>(undefined);

  const [addContentOpen, setAddContentOpen] = useState(false);
  const [designOpen, setDesignOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [deleteQuestionTarget, setDeleteQuestionTarget] =
    useState<Question | null>(null);
  const [deletingQuestion, setDeletingQuestion] = useState(false);

  const questionTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>(
    {}
  );
  const pendingQuestionSaveRef = useRef<Record<string, () => Promise<void>>>({});
  const formTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFormPatchRef = useRef<Parameters<typeof formsService.updateForm>[1] | null>(
    null
  );

  const loadForm = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const [data, integList] = await Promise.all([
        formsService.getForm(formId),
        platformService.listIntegrations().catch(() => []),
      ]);
      const sorted = [...data.questions].sort((a, b) => a.position - b.position);
      setForm({ ...data, questions: sorted });
      setIntegrations(integList);
      setSelectedId((prev) => prev ?? (sorted[0]?.id || "welcome"));
    } catch (err) {
      setLoadError(extractErrorMessage(err, "Failed to load form"));
    } finally {
      setLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    const qTimers = questionTimersRef.current;
    loadForm();
    return () => {
      if (formTimerRef.current) {
        clearTimeout(formTimerRef.current);
        formTimerRef.current = null;
        const merged = lastFormPatchRef.current;
        lastFormPatchRef.current = null;
        if (merged) {
          void formsService.updateForm(formId, merged).catch(() => {});
        }
      }
      Object.values(qTimers).forEach(clearTimeout);
      const pendingFns = { ...pendingQuestionSaveRef.current };
      pendingQuestionSaveRef.current = {};
      Object.values(pendingFns).forEach((fn) => {
        void fn();
      });
    };
  }, [formId, loadForm]);

  const executeFormSave = useCallback(
    async (patch: Parameters<typeof formsService.updateForm>[1]) => {
      try {
        setSavingState("saving");
        const updated = await formsService.updateForm(formId, patch);
        setForm((prev) =>
          prev
            ? {
                ...prev,
                title: updated.title,
                description: updated.description,
                theme: updated.theme,
                welcome_screen: updated.welcome_screen,
                settings: updated.settings,
                thank_you_message: updated.thank_you_message,
                updated_at: updated.updated_at,
              }
            : prev
        );
        setSavingState("saved");
      } catch (err) {
        setSavingState("error");
        showToast(extractErrorMessage(err, "Failed to save form changes"), "error");
      }
    },
    [formId, showToast]
  );

  const scheduleFormSave = useCallback(
    (patch: {
      title?: string;
      description?: string | null;
      theme?: ThemeConfig;
      welcome_screen?: WelcomeScreenConfig;
      settings?: FormSettingsConfig;
      thank_you_message?: string;
    }) => {
      lastFormPatchRef.current = { ...(lastFormPatchRef.current || {}), ...patch };
      setSavingState("saving");
      if (formTimerRef.current) clearTimeout(formTimerRef.current);
      formTimerRef.current = setTimeout(() => {
        const merged = lastFormPatchRef.current;
        lastFormPatchRef.current = null;
        if (merged) void executeFormSave(merged);
      }, 450);
    },
    [executeFormSave]
  );

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (
        formTimerRef.current !== null ||
        Object.keys(questionTimersRef.current).length > 0
      ) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  const persistQuestionPatch = useCallback(
    async (question: Question, immediate = false) => {
      const doSave = async () => {
        delete questionTimersRef.current[question.id];
        delete pendingQuestionSaveRef.current[question.id];
        try {
          setSavingState("saving");
          const updated = await formsService.updateQuestion(question.id, {
            title: question.title.trim() || "Untitled question",
            description: question.description,
            type: question.type,
            page_id: question.page_id,
            required: question.required,
            settings: question.settings,
            options: OPTION_TYPES.has(question.type)
              ? question.options.map((opt, idx) => ({
                  id: opt.id.startsWith("temp-") ? undefined : opt.id,
                  label: opt.label.trim() || `Option ${idx + 1}`,
                  value: opt.value,
                  position: idx,
                }))
              : undefined,
          });
          setForm((prev) =>
            prev
              ? {
                  ...prev,
                  questions: prev.questions.map((q) =>
                    q.id === updated.id ? updated : q
                  ),
                }
              : prev
          );
          setSavingState("saved");
        } catch (err) {
          setSavingState("error");
          showToast(extractErrorMessage(err, "Failed to save question"), "error");
        }
      };

      if (questionTimersRef.current[question.id]) {
        clearTimeout(questionTimersRef.current[question.id]);
        delete questionTimersRef.current[question.id];
      }

      if (immediate) {
        await doSave();
      } else {
        setSavingState("saving");
        pendingQuestionSaveRef.current[question.id] = doSave;
        questionTimersRef.current[question.id] = setTimeout(() => {
          void doSave();
        }, 450);
      }
    },
    [showToast]
  );

  const flushPendingSaves = useCallback(async () => {
    if (formTimerRef.current) {
      clearTimeout(formTimerRef.current);
      formTimerRef.current = null;
      const merged = lastFormPatchRef.current;
      lastFormPatchRef.current = null;
      if (merged) {
        await executeFormSave(merged);
      }
    }
    const pendingQIds = Object.keys(pendingQuestionSaveRef.current);
    for (const qId of pendingQIds) {
      if (questionTimersRef.current[qId]) {
        clearTimeout(questionTimersRef.current[qId]);
        delete questionTimersRef.current[qId];
      }
      const fn = pendingQuestionSaveRef.current[qId];
      delete pendingQuestionSaveRef.current[qId];
      if (fn) await fn();
    }
  }, [executeFormSave]);

  const handleAddQuestion = async (type: QuestionType) => {
    if (!form) return;
    const meta = QUESTION_TYPE_MAP[type];
    try {
      setSavingState("saving");
      const created = await formsService.addQuestion(form.id, {
        title: meta.defaultTitle,
        type,
        page_id: targetPageId || form.pages[0]?.id || null,
        required: false,
      });
      setForm((prev) =>
        prev
          ? {
              ...prev,
              questions: [...prev.questions, created].sort(
                (a, b) => a.position - b.position
              ),
            }
          : prev
      );
      setSelectedId(created.id);
      setActiveTab("content");
      setSavingState("saved");
      setTargetPageId(undefined);
      showToast(`Added ${meta.label} question`, "success");
    } catch (err) {
      setSavingState("error");
      showToast(extractErrorMessage(err, "Failed to add question"), "error");
    }
  };

  const handleChangeSelectedQuestion = (patch: Partial<Question>) => {
    if (!form || !selectedId || selectedId === "ending" || selectedId === "welcome") {
      return;
    }
    const target = form.questions.find((q) => q.id === selectedId);
    if (!target) return;

    const updatedQuestion: Question = {
      ...target,
      ...patch,
    };

    setForm((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((q) =>
              q.id === target.id ? updatedQuestion : q
            ),
          }
        : prev
    );

    const immediate = "required" in patch || "page_id" in patch;
    void persistQuestionPatch(updatedQuestion, immediate);
  };

  const handleChangeQuestionType = async (newType: QuestionType) => {
    if (!form || !selectedId || selectedId === "ending" || selectedId === "welcome") {
      return;
    }
    const target = form.questions.find((q) => q.id === selectedId);
    if (!target || target.type === newType) return;

    try {
      setSavingState("saving");
      const updated = await formsService.updateQuestion(target.id, {
        type: newType,
      });
      setForm((prev) =>
        prev
          ? {
              ...prev,
              questions: prev.questions.map((q) =>
                q.id === updated.id ? updated : q
              ),
            }
          : prev
      );
      setSavingState("saved");
      showToast(`Changed type to ${QUESTION_TYPE_MAP[newType].label}`, "info");
    } catch (err) {
      setSavingState("error");
      showToast(extractErrorMessage(err, "Could not change question type"), "error");
    }
  };

  const handleReorderQuestions = async (orderedIds: string[]) => {
    if (!form) return;
    const previousQuestions = form.questions;
    const byId = new Map(previousQuestions.map((q) => [q.id, q]));
    const optimistic = orderedIds
      .map((id, idx) => {
        const q = byId.get(id);
        return q ? { ...q, position: idx } : null;
      })
      .filter((q): q is Question => q !== null);

    setForm((prev) => (prev ? { ...prev, questions: optimistic } : prev));
    setSavingState("saving");

    try {
      const saved = await formsService.reorderQuestions(form.id, orderedIds);
      setForm((prev) => (prev ? { ...prev, questions: saved } : prev));
      setSavingState("saved");
    } catch (err) {
      setForm((prev) =>
        prev ? { ...prev, questions: previousQuestions } : prev
      );
      setSavingState("error");
      showToast(extractErrorMessage(err, "Failed to reorder questions"), "error");
    }
  };

  const handleDuplicateQuestion = async (question: Question) => {
    if (!form) return;
    try {
      setSavingState("saving");
      await flushPendingSaves();
      const created = await formsService.addQuestion(form.id, {
        title: `${question.title} (Copy)`,
        description: question.description,
        type: question.type,
        page_id: question.page_id,
        position: question.position + 1,
        required: question.required,
        settings: question.settings,
        options:
          question.options.length > 0
            ? question.options.map((opt, idx) => ({
                label: opt.label,
                value: `${opt.value}_copy_${idx + 1}`,
                position: idx,
              }))
            : undefined,
      });
      const refreshed = await formsService.getForm(form.id);
      setForm(refreshed);
      setSelectedId(created.id);
      setSavingState("saved");
      showToast("Question duplicated", "success");
    } catch (err) {
      setSavingState("error");
      showToast(extractErrorMessage(err, "Failed to duplicate question"), "error");
    }
  };

  const handleConfirmDeleteQuestion = async () => {
    if (!form || !deleteQuestionTarget) return;
    const deletedId = deleteQuestionTarget.id;
    if (questionTimersRef.current[deletedId]) {
      clearTimeout(questionTimersRef.current[deletedId]);
      delete questionTimersRef.current[deletedId];
    }
    delete pendingQuestionSaveRef.current[deletedId];
    try {
      setDeletingQuestion(true);
      await formsService.deleteQuestion(deletedId);
      const remaining = form.questions
        .filter((q) => q.id !== deletedId)
        .map((q, idx) => ({ ...q, position: idx }));
      setForm((prev) =>
        prev
          ? {
              ...prev,
              questions: remaining,
              logic_rules: (prev.logic_rules || []).filter(
                (r) =>
                  r.source_question_id !== deletedId &&
                  r.target_question_id !== deletedId
              ),
              status: remaining.length === 0 ? "draft" : prev.status,
            }
          : prev
      );
      if (selectedId === deletedId) {
        setSelectedId(remaining[0]?.id ?? null);
      }
      setDeleteQuestionTarget(null);
      showToast(
        remaining.length === 0 && form.status === "published"
          ? "Question deleted (form reverted to draft because it has no questions)"
          : "Question deleted",
        "success"
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to delete question"), "error");
    } finally {
      setDeletingQuestion(false);
    }
  };

  const handleAddPage = async () => {
    if (!form) return;
    try {
      const page = await formsService.addPage(form.id, {
        title: `Page ${form.pages.length + 1}`,
      });
      setForm((prev) =>
        prev ? { ...prev, pages: [...prev.pages, page] } : prev
      );
      showToast("Added new page", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not add page"), "error");
    }
  };

  const handleRenamePage = async (pageId: string, title: string) => {
    if (!form) return;
    try {
      const updated = await formsService.updatePage(form.id, pageId, { title });
      setForm((prev) =>
        prev
          ? {
              ...prev,
              pages: prev.pages.map((p) => (p.id === pageId ? updated : p)),
            }
          : prev
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not rename page"), "error");
    }
  };

  const handleDeletePage = async (pageId: string) => {
    if (!form) return;
    try {
      await formsService.deletePage(form.id, pageId);
      const refreshed = await formsService.getForm(form.id);
      setForm(refreshed);
      showToast("Page deleted", "info");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not delete page"), "error");
    }
  };

  const handleAddLogicRule = async (payload: {
    source_question_id: string;
    condition_operator: LogicOperator;
    condition_value?: unknown;
    action_type: LogicActionType;
    target_question_id?: string | null;
    target_url?: string | null;
  }) => {
    if (!form) return;
    try {
      const rule = await formsService.addLogicRule(form.id, payload);
      setForm((prev) =>
        prev ? { ...prev, logic_rules: [...prev.logic_rules, rule] } : prev
      );
      showToast("Logic rule added", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not add logic rule"), "error");
    }
  };

  const handleDeleteLogicRule = async (ruleId: string) => {
    if (!form) return;
    try {
      await formsService.deleteLogicRule(form.id, ruleId);
      setForm((prev) =>
        prev
          ? {
              ...prev,
              logic_rules: prev.logic_rules.filter((r) => r.id !== ruleId),
            }
          : prev
      );
      showToast("Logic rule removed", "info");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not delete logic rule"), "error");
    }
  };

  const handleAddComment = async (content: string, questionId?: string | null) => {
    if (!form) return;
    try {
      const created = await formsService.addComment(form.id, {
        content,
        question_id: questionId,
      });
      setForm((prev) =>
        prev ? { ...prev, comments: [created, ...prev.comments] } : prev
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not post comment"), "error");
    }
  };

  const handleToggleComment = async (commentId: string) => {
    if (!form) return;
    try {
      const updated = await formsService.toggleCommentResolved(
        form.id,
        commentId
      );
      setForm((prev) =>
        prev
          ? {
              ...prev,
              comments: prev.comments.map((c) =>
                c.id === commentId ? updated : c
              ),
            }
          : prev
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not update comment"), "error");
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!form) return;
    try {
      await formsService.deleteComment(form.id, commentId);
      setForm((prev) =>
        prev
          ? {
              ...prev,
              comments: prev.comments.filter((c) => c.id !== commentId),
            }
          : prev
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not delete comment"), "error");
    }
  };

  const handlePublish = async () => {
    if (!form) return;
    try {
      setPublishing(true);
      await flushPendingSaves();
      const updated = await formsService.publishForm(form.id);
      setForm(updated);
      showToast("Form published!", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not publish form"), "error");
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async () => {
    if (!form) return;
    try {
      setPublishing(true);
      const updated = await formsService.unpublishForm(form.id);
      setForm(updated);
      showToast("Form reverted to draft", "info");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not unpublish form"), "error");
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#08080A]">
        <div className="flex items-center gap-2.5 rounded-[4px] border border-white/[0.12] bg-[#0F0F13] px-4 py-2 text-xs font-mono-tech uppercase tracking-[0.14em] text-[#CBD5E1]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4FF00]" />
          <span>Loading form builder...</span>
        </div>
      </div>
    );
  }

  if (loadError || !form) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-cosmos p-6 text-center">
        <p className="font-display text-base font-semibold text-[#F4F3EE]">
          {loadError || "Form not found"}
        </p>
        <Link
          href="/dashboard"
          className="mt-4 rounded-[4px] border border-white/[0.16] bg-[#0F0F13] px-4 py-2 text-xs font-medium text-[#F4F3EE] transition hover:border-[#D4FF00] hover:text-[#D4FF00]"
        >
          Back to Workspace
        </Link>
      </div>
    );
  }

  const selectedQuestion =
    selectedId && selectedId !== "ending" && selectedId !== "welcome"
      ? form.questions.find((q) => q.id === selectedId) ?? null
      : null;
  const selectedQuestionIndex = selectedQuestion
    ? form.questions.findIndex((q) => q.id === selectedQuestion.id)
    : -1;
  const selectedWelcome = selectedId === "welcome";
  const selectedEnding = selectedId === "ending";
  const isPublished = form.status === "published";

  const handleUpdateWelcome = (patch: Partial<WelcomeScreenConfig>) => {
    const nextWelcome = { ...form.welcome_screen, ...patch };
    setForm((prev) => (prev ? { ...prev, welcome_screen: nextWelcome } : prev));
    scheduleFormSave({ welcome_screen: nextWelcome });
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-cosmos text-[#F4F3EE]">
      {/* Top Navigation Bar */}
      <header className="glass-header flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/[0.09] px-2.5 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5 lg:flex-initial">
          <Link
            href="/dashboard"
            onClick={() => void flushPendingSaves()}
            aria-label="Back to workspace"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-[#8E9099] transition hover:bg-white/[0.08] hover:text-[#F4F3EE]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <Link
            href="/dashboard"
            onClick={() => void flushPendingSaves()}
            aria-label="FormFlow Studio"
            className="group hidden shrink-0 xl:inline-flex"
          >
            <FormFlowMark size="sm" surface="dark" />
          </Link>

          <input
            type="text"
            value={form.title}
            onChange={(e) => {
              const title = e.target.value;
              setForm((prev) => (prev ? { ...prev, title } : prev));
              if (title.trim()) {
                scheduleFormSave({ title: title.trim() });
              }
            }}
            aria-label="Form title"
            className="font-display min-w-0 w-full flex-1 lg:w-40 xl:w-56 max-w-[260px] truncate rounded-[4px] border border-transparent bg-transparent px-1.5 sm:px-2 py-1 text-sm font-semibold tracking-tight text-[#F4F3EE] outline-none transition hover:border-white/[0.15] focus:border-[#D4FF00] focus:bg-[#0F0F13]"
          />

          <span className="font-mono-tech hidden items-center gap-1.5 text-[11px] text-[#8E9099] xl:inline-flex">
            {savingState === "saving" ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-[#2B59FF]" />
                <span>Saving...</span>
              </>
            ) : savingState === "error" ? (
              <button
                type="button"
                onClick={() => void loadForm()}
                className="inline-flex items-center gap-1 text-[#FF6B47] hover:underline"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Retry</span>
              </button>
            ) : (
              <>
                <Check className="h-3 w-3 text-[#00C47D]" />
                <span>Saved</span>
              </>
            )}
          </span>
        </div>

        {/* Center: Content / Workflow / Connect / Results */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Builder sections">
          {(
            [
              { id: "content", label: "Content" },
              { id: "workflow", label: "Workflow" },
              { id: "connect", label: "Connect" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-[4px] px-2.5 xl:px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.06em] transition ${
                activeTab === tab.id
                  ? "bg-[#F4F3EE] text-[#08080A]"
                  : "text-[#8E9099] hover:bg-white/[0.06] hover:text-[#F4F3EE]"
              }`}
            >
              {tab.label}
              {tab.id === "workflow" && form.logic_rules.length > 0 && (
                <span className="font-mono-tech ml-1.5 rounded-[2px] bg-[#2B59FF] px-1.5 py-0.5 text-[10px] text-white">
                  {form.logic_rules.length}
                </span>
              )}
            </button>
          ))}

          <div className="mx-1 xl:mx-1.5 h-4 w-px bg-white/[0.1]" />

          <Link
            href={`/forms/${form.id}/results`}
            onClick={() => void flushPendingSaves()}
            className="inline-flex items-center gap-1.5 rounded-[4px] px-2.5 xl:px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#8E9099] transition hover:bg-white/[0.06] hover:text-[#F4F3EE]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#2B59FF]" />
            <span>Results</span>
            <span className="font-mono-tech rounded-[2px] border border-white/10 bg-[#0F0F13] px-1.5 py-0.5 text-[10px] font-semibold text-[#CBD5E1]">
              {form.response_count}
            </span>
          </Link>
        </nav>

        {/* Right: Toolbar Actions */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setTargetPageId(undefined);
              setAddContentOpen(true);
            }}
            aria-label="Add content"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/[0.14] bg-[#0F0F13] px-2 sm:px-2.5 py-1.5 text-xs font-medium text-[#F4F3EE] transition hover:border-[#D4FF00]/60 hover:text-[#D4FF00]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Add content</span>
          </button>

          <button
            type="button"
            onClick={() => setDesignOpen(true)}
            title="Design & Theme"
            aria-label="Design & Theme"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/[0.14] bg-[#0F0F13] px-2 sm:px-2.5 py-1.5 text-xs font-medium text-[#F4F3EE] transition hover:border-white/30"
          >
            <Palette className="h-3.5 w-3.5 text-[#2B59FF]" />
            <span className="hidden xl:inline">Design</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void flushPendingSaves();
              setPreviewOpen(true);
            }}
            title="Live Preview"
            aria-label="Live Preview"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/[0.14] bg-[#0F0F13] px-2 sm:px-2.5 py-1.5 text-xs font-medium text-[#F4F3EE] transition hover:border-white/30"
          >
            <Eye className="h-3.5 w-3.5 text-[#D4FF00]" />
            <span className="hidden md:inline lg:hidden xl:inline">Preview</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Form settings"
            aria-label="Form settings"
            className="inline-flex items-center justify-center rounded-[4px] border border-white/[0.14] bg-[#0F0F13] p-1.5 text-[#F4F3EE] transition hover:border-white/30"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold transition ${
              isPublished
                ? "bg-[#00C47D] text-[#08080A] hover:brightness-110"
                : "bg-[#F4F3EE] text-[#08080A] hover:bg-[#D4FF00]"
            }`}
          >
            {isPublished ? (
              <>
                <Globe className="h-3.5 w-3.5" />
                <span>Share</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>Publish</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Mobile Section & Pane Switcher (< lg) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#08080A] px-3 py-1.5 lg:hidden">
        <div className="flex items-center gap-1">
          {(["content", "workflow", "connect"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-[3px] px-2.5 py-1 text-xs font-medium capitalize ${
                activeTab === tab
                  ? "bg-[#F4F3EE] text-[#08080A]"
                  : "text-[#8E9099]"
              }`}
            >
              {tab}
            </button>
          ))}
          <Link
            href={`/forms/${form.id}/results`}
            className="rounded-[3px] px-2.5 py-1 text-xs font-medium text-[#8E9099]"
          >
            Results
          </Link>
        </div>

        {activeTab === "content" && (
          <div className="ml-auto flex items-center gap-1 rounded-[4px] border border-white/[0.08] bg-[#0F0F13] p-0.5">
            {(
              [
                { id: "outline", label: "Outline" },
                { id: "canvas", label: "Canvas" },
                { id: "inspector", label: "Settings" },
              ] as const
            ).map((pane) => (
              <button
                key={pane.id}
                type="button"
                onClick={() => setMobilePane(pane.id)}
                className={`rounded-[3px] px-2.5 py-1 text-xs font-medium transition ${
                  mobilePane === pane.id
                    ? "bg-[#F4F3EE] text-[#08080A]"
                    : "text-[#8E9099]"
                }`}
              >
                {pane.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Workspace Area */}
      {activeTab === "content" ? (
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <div
            className={`${
              mobilePane === "outline" ? "flex w-full" : "hidden"
            } min-h-0 lg:flex lg:w-auto`}
          >
            <BuilderLeftPanel
              pages={form.pages}
              questions={form.questions}
              selectedId={selectedId}
              welcomeEnabled={Boolean(form.welcome_screen?.enabled)}
              onSelectQuestion={(id) => {
                setSelectedId(id);
                setMobilePane("canvas");
              }}
              onSelectWelcome={() => {
                setSelectedId("welcome");
                setMobilePane("canvas");
              }}
              onSelectEnding={() => {
                setSelectedId("ending");
                setMobilePane("canvas");
              }}
              onOpenAddContent={(pageId) => {
                setTargetPageId(pageId);
                setAddContentOpen(true);
              }}
              onAddPage={handleAddPage}
              onRenamePage={handleRenamePage}
              onDeletePage={handleDeletePage}
              onReorder={handleReorderQuestions}
              onDuplicateQuestion={handleDuplicateQuestion}
              onDeleteQuestion={setDeleteQuestionTarget}
            />
          </div>

          <div
            className={`${
              mobilePane === "canvas" ? "flex flex-1" : "hidden"
            } min-w-0 lg:flex lg:flex-1`}
          >
            <BuilderCanvas
              form={form}
              selectedQuestion={selectedQuestion}
              selectedWelcome={selectedWelcome}
              selectedEnding={selectedEnding}
              questionIndex={selectedQuestionIndex}
              onChangeQuestion={handleChangeSelectedQuestion}
              onChangeWelcome={handleUpdateWelcome}
              onChangeThankYou={(msg) => {
                setForm((prev) =>
                  prev ? { ...prev, thank_you_message: msg } : prev
                );
                scheduleFormSave({ thank_you_message: msg });
              }}
              onOpenAddContent={() => setAddContentOpen(true)}
            />
          </div>

          <div
            className={`${
              mobilePane === "inspector" ? "flex w-full" : "hidden"
            } min-h-0 lg:flex lg:w-auto`}
          >
            <BuilderRightPanel
              form={form}
              selectedQuestion={selectedQuestion}
              selectedWelcome={selectedWelcome}
              selectedEnding={selectedEnding}
              onChangeQuestion={handleChangeSelectedQuestion}
              onChangeQuestionType={handleChangeQuestionType}
              onChangeWelcome={handleUpdateWelcome}
              onChangeThankYou={(msg) => {
                setForm((prev) =>
                  prev ? { ...prev, thank_you_message: msg } : prev
                );
                scheduleFormSave({ thank_you_message: msg });
              }}
              onChangeRedirectUrl={(url) => {
                const nextSettings = { ...form.settings, redirect_url: url };
                setForm((prev) =>
                  prev ? { ...prev, settings: nextSettings } : prev
                );
                scheduleFormSave({ settings: nextSettings });
              }}
              onOpenWorkflow={() => setActiveTab("workflow")}
              onAddComment={handleAddComment}
              onToggleComment={handleToggleComment}
              onDeleteComment={handleDeleteComment}
              onDuplicateQuestion={handleDuplicateQuestion}
              onDeleteQuestion={setDeleteQuestionTarget}
            />
          </div>
        </div>
      ) : activeTab === "workflow" ? (
        <WorkflowEditor
          questions={form.questions}
          logicRules={form.logic_rules}
          onAddRule={handleAddLogicRule}
          onDeleteRule={handleDeleteLogicRule}
        />
      ) : (
        /* Connect Tab: Real Integrations status */
        <div className="flex-1 overflow-y-auto bg-cosmos p-4 sm:p-6">
          <div className="mx-auto max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F4F3EE]">
                  Connected Integrations
                </h2>
                <p className="text-xs text-[#8E9099]">
                  Form submissions dispatch automatically to enabled integrations
                  configured in your workspace.
                </p>
              </div>
              <Link
                href="/integrations"
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#F4F3EE] px-3.5 py-2 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00]"
              >
                <Plug className="h-3.5 w-3.5" />
                <span>Manage integrations</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {integrations.map((integ) => (
                <div
                  key={integ.id}
                  className="flex items-center justify-between rounded-[6px] border border-white/[0.1] bg-[#0F0F13] p-4"
                >
                  <div>
                    <p className="font-display text-sm font-semibold text-[#F4F3EE]">
                      {integ.name}
                    </p>
                    <p className="font-mono-tech mt-0.5 text-[11px] text-[#8E9099]">
                      Status:{" "}
                      <span className="capitalize font-medium text-[#CBD5E1]">
                        {integ.status}
                      </span>
                      {integ.requires_external_credentials &&
                        !integ.has_credentials &&
                        " · Credentials needed"}
                    </p>
                  </div>
                  <span
                    className={`font-mono-tech rounded-[3px] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                      integ.enabled && integ.status === "configured"
                        ? "border border-[#00C47D]/35 bg-[#00C47D]/15 text-[#00C47D]"
                        : "border border-white/[0.1] bg-[#08080A] text-[#8E9099]"
                    }`}
                  >
                    {integ.enabled && integ.status === "configured"
                      ? "Active"
                      : "Inactive"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <AddContentModal
        open={addContentOpen}
        onSelectType={handleAddQuestion}
        onClose={() => setAddContentOpen(false)}
      />

      <DesignModal
        open={designOpen}
        theme={form.theme}
        onChangeTheme={(theme) => {
          setForm((prev) => (prev ? { ...prev, theme } : prev));
          scheduleFormSave({ theme });
        }}
        onClose={() => setDesignOpen(false)}
      />

      <FormSettingsModal
        open={settingsOpen}
        form={form}
        onUpdateFields={(patch) => {
          setForm((prev) => (prev ? { ...prev, ...patch } : prev));
          scheduleFormSave(patch);
        }}
        onClose={() => setSettingsOpen(false)}
      />

      <ShareModal
        open={shareOpen}
        form={form}
        publishing={publishing}
        onPublish={handlePublish}
        onUnpublish={handleUnpublish}
        onClose={() => setShareOpen(false)}
      />

      {previewOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-white"
          role="dialog"
          aria-modal="true"
          aria-label="Live form preview"
        >
          <ConversationalFormPlayer
            form={form}
            mode="preview"
            onClosePreview={() => setPreviewOpen(false)}
          />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteQuestionTarget)}
        title="Delete this question?"
        description={`"${deleteQuestionTarget?.title ?? ""}" will be removed from this form.`}
        confirmLabel="Delete question"
        destructive
        loading={deletingQuestion}
        onConfirm={handleConfirmDeleteQuestion}
        onCancel={() => setDeleteQuestionTarget(null)}
      />
    </div>
  );
}
