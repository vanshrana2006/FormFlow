"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Contact,
  FileText,
  Layers,
  Plus,
  Sparkles,
  Zap,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AIAssistModal } from "@/components/builder/AIAssistModal";
import { useToast } from "@/components/common/ToastProvider";
import { CreateFormModal } from "@/components/dashboard/CreateFormModal";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Badge, Button, Card, EmptyState, MetricCard } from "@/components/ui";
import { extractErrorMessage } from "@/lib/api";
import { formatRelativeTime } from "@/lib/formatters";
import { formsService } from "@/services/formsService";
import { platformService } from "@/services/platformService";
import type {
  Automation,
  FormSummary,
  InsightsData,
  QuestionType,
} from "@/types/form";

export default function OverviewPage() {
  const router = useRouter();
  const { session } = useAuth();
  const { showToast } = useToast();

  const [forms, setForms] = useState<FormSummary[]>([]);
  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [contactCount, setContactCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [fData, iData, aData, cData] = await Promise.all([
        formsService.listForms({ sort_by: "updated_at" }),
        platformService.getInsights({ days: 30 }),
        platformService.listAutomations(),
        platformService.listContacts(),
      ]);
      setForms(fData);
      setInsights(iData);
      setAutomations(aData);
      setContactCount(cData.length);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load overview"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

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
    showToast("Created form from draft", "success");
    router.push(`/forms/${created.id}/edit`);
  };

  const maxTrend = insights
    ? Math.max(1, ...insights.daily_trend.map((d) => d.count))
    : 1;
  const activeAutomations = automations.filter((a) => a.enabled).length;

  return (
    <WorkspaceShell
      title="Overview"
      subtitle={`${session?.workspace_name || "Workspace"} performance & live activity`}
      onCreateForm={() => setCreateOpen(true)}
      formCount={forms.length}
      headerActions={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAiOpen(true)}
            icon={<Sparkles className="h-3.5 w-3.5 text-[#D4FF00]" />}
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
        <div className="mx-auto max-w-7xl 2xl:max-w-[1400px] space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 rounded-[6px] border border-white/[0.12] bg-[#0F0F13] px-6 py-5">
            <div>
              <p className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.18em] text-[#D4FF00]">
                {"// "}
                {session?.workspace_name || "Workspace"}
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-[#F4F3EE]">
                Welcome back{session?.name ? `, ${session.name.split(" ")[0]}` : ""}
              </h2>
              <p className="mt-1 text-sm text-[#8E9099]">
                Monitor live form collection, conversion rates, and automated audience workflows.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard"
                className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3.5 text-xs font-medium text-[#F4F3EE] transition hover:border-white/30"
              >
                <span>All forms</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#8E9099]" />
              </Link>
              <Link
                href="/insights"
                className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3.5 text-xs font-medium text-[#F4F3EE] transition hover:border-[#D4FF00]/50 hover:text-[#D4FF00]"
              >
                <BarChart3 className="h-3.5 w-3.5 text-[#2B59FF]" />
                <span>Full insights</span>
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-[6px] border border-white/[0.08] bg-[#0F0F13] p-5"
                />
              ))}
            </div>
          ) : forms.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-6 w-6" />}
              title="No forms in this workspace yet"
              description="Build your first conversational form to start tracking response trends, completion rates, and contacts."
              primaryAction={
                <Button
                  onClick={() => setCreateOpen(true)}
                  icon={<Plus className="h-4 w-4" />}
                >
                  Create your first form
                </Button>
              }
              secondaryAction={
                <Button
                  variant="outline"
                  onClick={() => setAiOpen(true)}
                  icon={<Sparkles className="h-4 w-4 text-[#D4FF00]" />}
                >
                  Draft with Assistant
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                  label="Total forms"
                  value={insights?.total_forms ?? forms.length}
                  hint={`${insights?.published_forms ?? 0} published`}
                  icon={<FileText className="h-3.5 w-3.5" />}
                />
                <MetricCard
                  label="Submissions (all time)"
                  value={insights?.total_responses ?? 0}
                  hint="Persisted responses"
                  accent="cobalt"
                  icon={<BarChart3 className="h-3.5 w-3.5" />}
                />
                <MetricCard
                  label="Completion rate"
                  value={`${insights?.average_completion_rate ?? 0}%`}
                  hint="Across completed forms"
                  accent="emerald"
                  icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                />
                <MetricCard
                  label="Audience & flows"
                  value={contactCount}
                  hint={`${activeAutomations} active automation${activeAutomations === 1 ? "" : "s"}`}
                  accent="amber"
                  icon={<Contact className="h-3.5 w-3.5" />}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <Card className="overflow-hidden lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
                    <div>
                      <h3 className="font-display text-sm font-semibold tracking-tight text-[#F4F3EE]">
                        Recent Forms
                      </h3>
                      <p className="font-mono-tech text-[11px] text-[#7A7B86]">
                        Sorted by most recently updated
                      </p>
                    </div>
                    <Link
                      href="/dashboard"
                      className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#2B59FF] hover:text-[#D4FF00]"
                    >
                      Manage all &rarr;
                    </Link>
                  </div>
                  <div className="divide-y divide-white/[0.07]">
                    {forms.slice(0, 5).map((form) => (
                      <div
                        key={form.id}
                        className="flex flex-col items-start justify-between gap-2.5 px-4 sm:px-5 py-3.5 transition hover:bg-white/[0.03] sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/forms/${form.id}/edit`}
                            className="font-display block truncate text-sm font-medium text-[#F4F3EE] hover:text-[#D4FF00]"
                          >
                            {form.title}
                          </Link>
                          <p className="font-mono-tech mt-0.5 text-[11px] text-[#7A7B86]">
                            {form.question_count} questions · Updated{" "}
                            {formatRelativeTime(form.updated_at)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <Badge
                            tone={form.status === "published" ? "published" : "draft"}
                            dot
                          >
                            {form.status === "published" ? "Published" : "Draft"}
                          </Badge>
                          <Link
                            href={`/forms/${form.id}/results`}
                            className="font-mono-tech tabular-nums rounded-[3px] border border-white/[0.12] bg-[#08080A] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] transition hover:border-[#D4FF00]/50 hover:text-[#D4FF00]"
                          >
                            {form.response_count} resp.
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <div className="space-y-5 lg:col-span-5">
                  <Card className="p-5">
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                      <div>
                        <h3 className="font-display text-sm font-semibold tracking-tight text-[#F4F3EE]">
                          30-Day Submission Pulse
                        </h3>
                        <p className="font-mono-tech text-[11px] text-[#7A7B86]">
                          Daily persisted response counts
                        </p>
                      </div>
                      <Link
                        href="/insights"
                        className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#2B59FF] hover:text-[#D4FF00]"
                      >
                        Details
                      </Link>
                    </div>
                    {!insights || insights.daily_trend.length === 0 ? (
                      <div className="py-10 text-center text-xs text-[#8E9099]">
                        No submissions recorded in the past 30 days.
                      </div>
                    ) : (
                      <div className="mt-5 overflow-x-auto pb-1">
                        <div className="flex h-32 min-w-[260px] items-end gap-2 border-b border-white/[0.08] pb-2">
                        {insights.daily_trend.map((pt, i) => {
                          const h = Math.max(
                            10,
                            Math.round((pt.count / maxTrend) * 100)
                          );
                          return (
                            <div
                              key={pt.date}
                              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                              title={`${pt.date}: ${pt.count} submission(s)`}
                            >
                              <span className="font-mono-tech tabular-nums text-[10px] font-semibold text-[#CBD5E1]">
                                {pt.count}
                              </span>
                              <div className="flex w-full flex-1 items-end justify-center">
                                <div
                                  style={{ height: `${h}%` }}
                                  className={`w-full max-w-[26px] rounded-t-[2px] transition-all ${
                                    i === insights.daily_trend.length - 1
                                      ? "bg-[#D4FF00]"
                                      : "bg-[#2B59FF]"
                                  }`}
                                />
                              </div>
                              <span className="font-mono-tech truncate text-[10px] text-[#7A7B86]">
                                {pt.date.slice(5)}
                              </span>
                            </div>
                          );
                        })}
                        </div>
                      </div>
                    )}
                  </Card>

                  <Card className="p-5">
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                      <div className="flex items-center gap-2">
                        <Zap className="h-4 w-4 text-[#D4FF00]" />
                        <h3 className="font-display text-sm font-semibold tracking-tight text-[#F4F3EE]">
                          Active Automations
                        </h3>
                      </div>
                      <Link
                        href="/automations"
                        className="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#2B59FF] hover:text-[#D4FF00]"
                      >
                        Open flows
                      </Link>
                    </div>
                    {automations.length === 0 ? (
                      <p className="mt-3 text-xs text-[#8E9099]">
                        No automations created yet.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {automations.slice(0, 3).map((auto) => (
                          <div
                            key={auto.id}
                            className="flex items-center justify-between rounded-[4px] border border-white/[0.08] bg-[#08080A] px-3 py-2 text-xs"
                          >
                            <span className="truncate font-medium text-[#F4F3EE]">
                              {auto.name}
                            </span>
                            <Badge
                              tone={
                                auto.last_status === "success"
                                  ? "success"
                                  : auto.last_status === "partial"
                                  ? "warning"
                                  : auto.enabled
                                  ? "info"
                                  : "neutral"
                              }
                            >
                              {auto.last_status || (auto.enabled ? "Ready" : "Paused")}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                </div>
              </div>
            </>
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
    </WorkspaceShell>
  );
}
