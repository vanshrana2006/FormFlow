"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CheckCircle2,
  FileText,
  Layers,
  LayoutGrid,
  List,
  MessageSquareText,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AIAssistModal } from "@/components/builder/AIAssistModal";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useToast } from "@/components/common/ToastProvider";
import { CreateFormModal } from "@/components/dashboard/CreateFormModal";
import { FormCard } from "@/components/dashboard/FormCard";
import { RenameFormModal } from "@/components/dashboard/RenameFormModal";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import {
  Badge,
  Button,
  Card,
  CardSkeleton,
  EmptyState,
  MetricCard,
} from "@/components/ui";
import { extractErrorMessage } from "@/lib/api";
import { formsService } from "@/services/formsService";
import type { FormSummary, QuestionType } from "@/types/form";

export function DashboardClient() {
  const router = useRouter();
  const { showToast } = useToast();
  const { session } = useAuth();

  const [forms, setForms] = useState<FormSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">(
    "all"
  );
  const [sortBy, setSortBy] = useState<"updated_at" | "created_at" | "title">(
    "updated_at"
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const [renameTarget, setRenameTarget] = useState<FormSummary | null>(null);
  const [renaming, setRenaming] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<FormSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchForms = useCallback(
    async (searchQuery: string, status: string, sort: string) => {
      try {
        setLoading(true);
        setError(null);
        const data = await formsService.listForms({
          search: searchQuery,
          status,
          sort_by: sort,
        });
        setForms(data);
      } catch (err) {
        setError(extractErrorMessage(err, "Failed to load forms"));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchForms(search, statusFilter, sortBy);
    }, 150);
    return () => clearTimeout(timer);
  }, [search, statusFilter, sortBy, fetchForms]);

  const handleCreateForm = async (title: string, description: string) => {
    try {
      setCreating(true);
      const created = await formsService.createForm({
        title,
        description: description || null,
      });
      setCreateOpen(false);
      showToast("Form created", "success");
      router.push(`/forms/${created.id}/edit`);
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not create form"), "error");
    } finally {
      setCreating(false);
    }
  };

  const handleApplyAIDraft = async (draft: {
    title: string;
    description: string | null;
    questions: Array<{
      title: string;
      description: string | null;
      type: QuestionType;
      required: boolean;
      options: string[];
    }>;
  }) => {
    const created = await formsService.createForm({
      title: draft.title,
      description: draft.description,
    });
    for (const q of draft.questions) {
      await formsService.addQuestion(created.id, {
        title: q.title,
        description: q.description,
        type: q.type,
        required: q.required,
        options:
          q.options.length > 0
            ? q.options.map((lbl, idx) => ({ label: lbl, position: idx }))
            : undefined,
      });
    }
    showToast("Created form from template draft", "success");
    router.push(`/forms/${created.id}/edit`);
  };

  const handleRenameForm = async (title: string) => {
    if (!renameTarget) return;
    try {
      setRenaming(true);
      await formsService.updateForm(renameTarget.id, { title });
      setForms((prev) =>
        prev.map((f) => (f.id === renameTarget.id ? { ...f, title } : f))
      );
      setRenameTarget(null);
      showToast("Form renamed", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not rename form"), "error");
    } finally {
      setRenaming(false);
    }
  };

  const handleDuplicateForm = async (form: FormSummary) => {
    try {
      const duplicated = await formsService.duplicateForm(form.id);
      showToast("Form duplicated", "success");
      setForms((prev) => [
        {
          id: duplicated.id,
          title: duplicated.title,
          description: duplicated.description,
          status: duplicated.status,
          share_id: duplicated.share_id,
          theme: duplicated.theme,
          thank_you_message: duplicated.thank_you_message,
          question_count: duplicated.questions.length,
          response_count: 0,
          created_at: duplicated.created_at,
          updated_at: duplicated.updated_at,
        },
        ...prev,
      ]);
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not duplicate form"), "error");
    }
  };

  const handleTogglePublish = async (form: FormSummary) => {
    try {
      const updated =
        form.status === "published"
          ? await formsService.unpublishForm(form.id)
          : await formsService.publishForm(form.id);
      setForms((prev) =>
        prev.map((f) =>
          f.id === form.id
            ? { ...f, status: updated.status, share_id: updated.share_id }
            : f
        )
      );
      showToast(
        updated.status === "published"
          ? "Form published"
          : "Form reverted to draft",
        updated.status === "published" ? "success" : "info"
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not update publish status"), "error");
    }
  };

  const handleDeleteForm = async () => {
    if (!deleteTarget) return;
    try {
      setDeleting(true);
      await formsService.deleteForm(deleteTarget.id);
      setForms((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast("Form deleted", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not delete form"), "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyLink = async (form: FormSummary) => {
    if (!form.share_id) return;
    const url = `${window.location.origin}/form/${form.share_id}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Public link copied to clipboard", "success");
    } catch {
      showToast(url, "info");
    }
  };

  const workspaceTitle = session?.workspace_name || "Workspace";
  const publishedCount = forms.filter((f) => f.status === "published").length;
  const draftCount = forms.length - publishedCount;
  const totalResponses = forms.reduce((acc, f) => acc + (f.response_count || 0), 0);
  const totalQuestions = forms.reduce((acc, f) => acc + (f.question_count || 0), 0);
  const maxFormResponses = Math.max(
    1,
    ...forms.map((f) => f.response_count || 0)
  );

  return (
    <WorkspaceShell
      title="Forms"
      subtitle="Create conversational forms, customize branding, and track live responses"
      badge={
        <Badge tone="info" className="tabular-nums">
          {forms.length} {forms.length === 1 ? "form" : "forms"}
        </Badge>
      }
      onCreateForm={() => setCreateOpen(true)}
      formCount={forms.length}
      workspaceName={workspaceTitle}
      headerActions={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAiOpen(true)}
            icon={<Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />}
          >
            <span className="hidden sm:inline">Form Assistant</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setCreateOpen(true)}
            icon={<Plus className="h-3.5 w-3.5" />}
          >
            <span>New form</span>
          </Button>
        </>
      }
    >
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#38BDF8]">
                {workspaceTitle}
              </p>
              <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-[#F8FAFC]">
                Your Forms
              </h2>
            </div>
            <div className="hidden items-center gap-2 text-xs text-[#94A3B8] sm:flex">
              <span className="text-emerald-300">{publishedCount} live</span>
              <span>·</span>
              <span>{draftCount} draft</span>
            </div>
          </div>

          {!loading && forms.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                <MetricCard
                  label="Total forms"
                  value={forms.length}
                  hint={`${draftCount} in draft`}
                  icon={<Layers className="h-3.5 w-3.5" />}
                />
                <MetricCard
                  label="Published forms"
                  value={publishedCount}
                  hint="Live share links"
                  accent="emerald"
                  icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                />
                <MetricCard
                  label="Total responses"
                  value={totalResponses}
                  hint="Collected across workspace"
                  accent="cobalt"
                  icon={<BarChart3 className="h-3.5 w-3.5" />}
                />
                <MetricCard
                  label="Questions authored"
                  value={totalQuestions}
                  hint={`Avg ${(totalQuestions / forms.length).toFixed(1)} per form`}
                  icon={<MessageSquareText className="h-3.5 w-3.5" />}
                />
              </div>

              {/* Real Data Response Visualization Strip */}
              <Card className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#94A3B8]">
                    Response Activity by Form
                  </span>
                  <span className="tabular-nums text-xs text-[#CBD5E1]">
                    {totalResponses} total submissions
                  </span>
                </div>
                <div className="space-y-2">
                  {forms.slice(0, 4).map((f) => {
                    const widthPct =
                      totalResponses > 0
                        ? Math.max(
                            4,
                            Math.round((f.response_count / maxFormResponses) * 100)
                          )
                        : 4;
                    return (
                      <div key={f.id} className="flex items-center gap-3 text-xs">
                        <span className="w-40 truncate text-[#CBD5E1]">
                          {f.title}
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] transition-all duration-500"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        <span className="tabular-nums w-10 text-right font-medium text-[#94A3B8]">
                          {f.response_count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </>
          )}

          {/* Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-[#0D1020]/80 px-3.5 py-2.5 backdrop-blur-xl">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search forms..."
                  aria-label="Search forms"
                  className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] py-1.5 pl-9 pr-8 text-sm text-white outline-none transition placeholder:text-[#64748B] focus:border-[#8B5CF6]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#94A3B8] hover:bg-white/[0.08] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="hidden items-center rounded-xl border border-white/[0.08] bg-white/[0.04] p-0.5 sm:inline-flex">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "published", label: "Published" },
                    { id: "draft", label: "Draft" },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter(st.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      statusFilter === st.id
                        ? "bg-[#8B5CF6]/25 text-white"
                        : "text-[#94A3B8] hover:text-white"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(
                    e.target.value as "all" | "published" | "draft"
                  )
                }
                className="rounded-xl border border-white/[0.12] bg-[#080A16] px-2.5 py-1.5 text-xs font-medium text-white outline-none focus:border-[#8B5CF6] sm:hidden"
              >
                <option value="all">All statuses</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>

              <select
                aria-label="Sort forms"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as "updated_at" | "created_at" | "title"
                  )
                }
                className="rounded-xl border border-white/[0.12] bg-[#080A16] px-3 py-1.5 text-xs font-medium text-white outline-none focus:border-[#8B5CF6]"
              >
                <option value="updated_at">Last updated</option>
                <option value="created_at">Date created</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.04] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                className={`rounded-lg p-1.5 transition ${
                  viewMode === "grid"
                    ? "bg-[#8B5CF6]/25 text-white"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="List view"
                className={`rounded-lg p-1.5 transition ${
                  viewMode === "list"
                    ? "bg-[#8B5CF6]/25 text-white"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center justify-between rounded-2xl border border-rose-500/35 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void fetchForms(search, statusFilter, sortBy)}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <CardSkeleton key={n} />
              ))}
            </div>
          ) : forms.length === 0 ? (
            <div className="pt-4">
              <EmptyState
                icon={<FileText className="h-6 w-6" />}
                title={
                  search || statusFilter !== "all"
                    ? "No matching forms"
                    : "Create your first form"
                }
                description={
                  search || statusFilter !== "all"
                    ? "Try adjusting your search query or status filter to locate your form."
                    : "Design a conversational flow, apply custom branding, and publish a shareable link in minutes."
                }
                primaryAction={
                  search || statusFilter !== "all" ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("all");
                      }}
                    >
                      Clear filters
                    </Button>
                  ) : (
                    <Button
                      onClick={() => setCreateOpen(true)}
                      icon={<Plus className="h-4 w-4" />}
                    >
                      Create your first form
                    </Button>
                  )
                }
                secondaryAction={
                  !search && statusFilter === "all" ? (
                    <Button
                      variant="outline"
                      onClick={() => setAiOpen(true)}
                      icon={<Sparkles className="h-4 w-4 text-[#38BDF8]" />}
                    >
                      Draft with Form Assistant
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {forms.map((form) => (
                <FormCard
                  key={form.id}
                  form={form}
                  viewMode="grid"
                  onRename={setRenameTarget}
                  onDuplicate={handleDuplicateForm}
                  onDelete={setDeleteTarget}
                  onTogglePublish={handleTogglePublish}
                  onCopyLink={handleCopyLink}
                />
              ))}
            </div>
          ) : (
            <div className="overflow-visible rounded-2xl border border-white/[0.1] bg-[#0D1020]/80 backdrop-blur-xl">
              {forms.map((form) => (
                <FormCard
                  key={form.id}
                  form={form}
                  viewMode="list"
                  onRename={setRenameTarget}
                  onDuplicate={handleDuplicateForm}
                  onDelete={setDeleteTarget}
                  onTogglePublish={handleTogglePublish}
                  onCopyLink={handleCopyLink}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <CreateFormModal
        open={createOpen}
        loading={creating}
        onSubmit={handleCreateForm}
        onClose={() => setCreateOpen(false)}
      />

      <AIAssistModal
        open={aiOpen}
        onApplyDraft={handleApplyAIDraft}
        onClose={() => setAiOpen(false)}
      />

      <RenameFormModal
        open={Boolean(renameTarget)}
        initialTitle={renameTarget?.title ?? ""}
        loading={renaming}
        onSubmit={handleRenameForm}
        onClose={() => setRenameTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this form?"
        description={`"${deleteTarget?.title ?? ""}" and all of its questions and collected responses will be permanently removed.`}
        confirmLabel="Delete form"
        destructive
        loading={deleting}
        onConfirm={handleDeleteForm}
        onCancel={() => setDeleteTarget(null)}
      />
    </WorkspaceShell>
  );
}
