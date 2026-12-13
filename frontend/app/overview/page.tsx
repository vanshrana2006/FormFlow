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
            icon={<Sparkles className="h-3.5 w-3.5 text-[#0445AF]" />}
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
          {/* Welcome Banner */}
          <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[#E6E4DE] bg-white px-6 py-5 shadow-[0_1px_2px_rgba(20,20,19,0.03)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#86867F]">
                {session?.workspace_name || "Workspace"}
              </p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#141413]">
                Welcome back{session?.name ? `, ${session.name.split(" ")[0]}` : ""}
              </h2>
              <p className="mt-1 text-sm text-[#73736D]">
                Monitor live form collection, conversion rates, and automated audience workflows.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6E4DE] bg-white px-3.5 text-xs font-medium text-[#141413] transition hover:bg-[#FAF9F7]"
              >
                <span>All forms</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#86867F]" />
              </Link>
              <Link
                href="/insights"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6E4DE] bg-white px-3.5 text-xs font-medium text-[#141413] transition hover:bg-[#FAF9F7]"
              >
                <BarChart3 className="h-3.5 w-3.5 text-[#0445AF]" />
                <span>Full insights</span>
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl border border-[#E6E4DE] bg-white p-5"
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
                  icon={<Sparkles className="h-4 w-4 text-[#0445AF]" />}
                >
                  Draft with Assistant
                </Button>
              }
            />
          ) : (
            <>
              {/* Real KPI Row */}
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
                {/* Recent Forms Table */}
                <Card className="overflow-hidden lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-[#F1F0EC] px-5 py-4">
                    <div>
                      <h3 className="text-sm font-semibold text-[#141413]">
                        Recent Forms
                      </h3>
                      <p className="text-xs text-[#86867F]">
                        Sorted by most recently updated
                      </p>
                    </div>
                    <Link
                      href="/"
                      className="text-xs font-medium text-[#0445AF] hover:underline"
                    >
                      Manage all
                    </Link>
                  </div>
                  <div className="divide-y divide-[#F1F0EC]">
                    {forms.slice(0, 5).map((form) => (
                      <div
                        key={form.id}
                        className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-[#FAF9F7]"
                      >
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/forms/${form.id}/edit`}
                            className="block truncate text-sm font-medium text-[#141413] hover:text-[#0445AF]"
                          >
                            {form.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-[#86867F]">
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
                            className="tabular-nums rounded-lg border border-[#E6E4DE] bg-white px-2.5 py-1 text-xs font-medium text-[#585852] transition hover:border-[#D0CEC6] hover:text-[#141413]"
                          >
                            {form.response_count} resp.
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* 30-Day Activity & Quick Operations */}
                <div className="space-y-5 lg:col-span-5">
                  <Card className="p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-[#141413]">
                          30-Day Submission Pulse
                        </h3>
                        <p className="text-xs text-[#86867F]">
                          Daily persisted response counts
                        </p>
                      </div>
                      <Link
                        href="/insights"
                        className="text-xs font-medium text-[#0445AF] hover:underline"
                      >
                        Details
                      </Link>
                    </div>
                    {!insights || insights.daily_trend.length === 0 ? (
                      <div className="py-10 text-center text-xs text-[#86867F]">
                        No submissions recorded in the past 30 days.
                      </div>
                    ) : (
                      <div className="mt-5 flex h-32 items-end gap-2 border-b border-[#E6E4DE] pb-2">
                        {insights.daily_trend.map((pt) => {
                          const h = Math.max(
                            10,
                            Math.round((pt.count / maxTrend) * 100)
                          );
                          return (
                            <div
                              key={pt.date}
                              className="flex flex-1 flex-col items-center gap-1"
                              title={`${pt.date}: ${pt.count} submission(s)`}
                            >
                              <span className="tabular-nums text-[10px] font-semibold text-[#585852]">
                                {pt.count}
                              </span>
                              <div
                                style={{ height: `${h}%` }}
                                className="w-full max-w-[28px] rounded-t-md bg-[#141413]"
                              />
                              <span className="truncate text-[10px] text-[#86867F]">
                                {pt.date.slice(5)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Card>

                  <Card className="p-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Zap className="h-4 w-4 text-[#0445AF]" />
                        <h3 className="text-sm font-semibold text-[#141413]">
                          Active Automations
                        </h3>
                      </div>
                      <Link
                        href="/automations"
                        className="text-xs font-medium text-[#0445AF] hover:underline"
                      >
                        Open flows
                      </Link>
                    </div>
                    {automations.length === 0 ? (
                      <p className="mt-3 text-xs text-[#86867F]">
                        No automations created yet.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2">
                        {automations.slice(0, 3).map((auto) => (
                          <div
                            key={auto.id}
                            className="flex items-center justify-between rounded-xl border border-[#F1F0EC] bg-[#FAF9F7] px-3 py-2 text-xs"
                          >
                            <span className="truncate font-medium text-[#141413]">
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
