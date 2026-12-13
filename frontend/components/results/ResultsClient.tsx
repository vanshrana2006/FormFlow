"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Inbox,
  Loader2,
  Pencil,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Table2,
  Users,
  X,
} from "lucide-react";
import { QuestionTypeBadge } from "@/components/common/QuestionTypeBadge";
import { Badge, EmptyState, MetricCard } from "@/components/ui";
import {
  downloadAuthenticatedFile,
  extractErrorMessage,
  resolveBackendUrl,
} from "@/lib/api";
import { formatDateTime, formatRelativeTime } from "@/lib/formatters";
import { formsService } from "@/services/formsService";
import { platformService } from "@/services/platformService";
import type {
  FormAnalytics,
  FormDetail,
  FormResponseRecord,
  Question,
} from "@/types/form";

type ResultsTab = "summary" | "responses";

interface ResultsClientProps {
  formId: string;
}

export function ResultsClient({ formId }: ResultsClientProps) {
  const [form, setForm] = useState<FormDetail | null>(null);
  const [analytics, setAnalytics] = useState<FormAnalytics | null>(null);
  const [responses, setResponses] = useState<FormResponseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ResultsTab>("summary");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedResponse, setSelectedResponse] =
    useState<FormResponseRecord | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [summaryPoints, setSummaryPoints] = useState<string[] | null>(null);
  const [summaryNote, setSummaryNote] = useState<string | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);
        const [formData, analyticsData, responsesData] = await Promise.all([
          formsService.getForm(formId),
          formsService.getAnalytics(formId),
          formsService.listResponses(formId),
        ]);
        setForm(formData);
        setAnalytics(analyticsData);
        setResponses(responsesData);
      } catch (err) {
        setError(extractErrorMessage(err, "Failed to load form results"));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [formId]
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!selectedResponse) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedResponse(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedResponse]);

  const questionMap = useMemo(() => {
    const map = new Map<string, Question>();
    form?.questions.forEach((q) => map.set(q.id, q));
    return map;
  }, [form]);

  const formatAnswerDisplay = useCallback(
    (question: Question | undefined, rawVal: unknown): string => {
      if (rawVal === null || rawVal === undefined || rawVal === "") {
        return "—";
      }
      if (!question) return String(rawVal);

      if (
        question.type === "multiple_choice" ||
        question.type === "dropdown" ||
        question.type === "picture_choice"
      ) {
        const match = question.options.find(
          (o) => o.value === String(rawVal)
        );
        return match ? match.label : String(rawVal);
      }

      if (question.type === "checkbox" || question.type === "ranking") {
        if (Array.isArray(rawVal)) {
          return rawVal
            .map(
              (v) =>
                question.options.find((o) => o.value === String(v))?.label ||
                String(v)
            )
            .join(", ");
        }
      }

      if (question.type === "yes_no") {
        const val = String(rawVal).toLowerCase();
        if (val === "yes") {
          return (question.settings?.yes_label as string) || "Yes";
        }
        if (val === "no") {
          return (question.settings?.no_label as string) || "No";
        }
      }

      if (question.type === "rating") {
        const scale =
          typeof question.settings?.rating_scale === "number"
            ? question.settings.rating_scale
            : 5;
        return `${rawVal} / ${scale}`;
      }

      if (question.type === "nps") {
        return `${rawVal} / 10`;
      }

      if (typeof rawVal === "object") {
        const obj = rawVal as Record<string, unknown>;
        if ("filename" in obj) return String(obj.filename);
        if ("street" in obj) {
          return [obj.street, obj.city, obj.state, obj.postal_code, obj.country]
            .filter(Boolean)
            .join(", ");
        }
        return Object.entries(obj)
          .map(([k, v]) => `${k}: ${v}`)
          .join("; ");
      }

      return String(rawVal);
    },
    []
  );

  const filteredResponses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return responses;
    return responses.filter((r) =>
      r.answers.some((a) =>
        formatAnswerDisplay(questionMap.get(a.question_id), a.answer_value)
          .toLowerCase()
          .includes(q)
      )
    );
  }, [formatAnswerDisplay, questionMap, responses, searchTerm]);

  const selectedRespIndex = selectedResponse
    ? filteredResponses.findIndex((r) => r.id === selectedResponse.id)
    : -1;

  const handleOpenResponseDetail = async (resp: FormResponseRecord) => {
    setSelectedResponse(resp);
    try {
      setLoadingDetail(true);
      const fresh = await formsService.getResponse(formId, resp.id);
      setSelectedResponse(fresh);
    } catch {
      // Keep list record already loaded
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleRunSummary = async () => {
    try {
      const res = await platformService.aiAssist({
        prompt: "summarize",
        mode: "summarize_responses",
        form_id: formId,
      });
      setSummaryPoints(res.summary_points);
      setSummaryNote(res.message);
    } catch {
      setSummaryPoints(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F7F7F6]">
        <div className="flex items-center gap-2.5 text-sm text-[#5E5E5E]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading results...</span>
        </div>
      </div>
    );
  }

  if (error || !form || !analytics) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-cosmos p-6 text-center">
        <p className="text-base font-semibold text-white">
          {error || "Results unavailable"}
        </p>
        <Link
          href="/dashboard"
          className="mt-4 rounded-xl border border-white/[0.14] bg-white/[0.06] px-4 py-2 text-sm font-medium text-white transition hover:bg-white/[0.12]"
        >
          Back to Workspace
        </Link>
      </div>
    );
  }

  const orderedQuestions = [...form.questions].sort(
    (a, b) => a.position - b.position
  );

  return (
    <div className="flex min-h-screen flex-col bg-cosmos text-[#F8FAFC]">
      {/* Top Header */}
      <header className="glass-header sticky top-0 z-20 flex h-14 items-center justify-between border-b border-white/[0.08] px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/dashboard"
            aria-label="Back to workspace"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] transition hover:bg-white/[0.08] hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold text-[#F8FAFC]">
                {form.title}
              </h1>
              <Badge tone={form.status === "published" ? "published" : "draft"} dot>
                {form.status === "published" ? "Published" : "Draft"}
              </Badge>
            </div>
            <p className="text-xs text-[#94A3B8]">Results &amp; Analytics</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData(true)}
            title="Refresh responses"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-[#E2E8F0] transition hover:bg-white/[0.1] hover:text-white"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <Link
            href={`/forms/${form.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] transition hover:bg-white/[0.1] hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit form</span>
          </Link>

          {form.status === "published" && form.share_id && (
            <Link
              href={`/form/${form.share_id}`}
              target="_blank"
              className="hidden items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] transition hover:bg-white/[0.1] hover:text-white sm:inline-flex"
            >
              <span>Live form</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}

          <a
            href={formsService.getCsvExportUrl(form.id)}
            download
            onClick={(e) => {
              e.preventDefault();
              void downloadAuthenticatedFile(
                formsService.getCsvExportUrl(form.id),
                `formflow-${form.id}-responses.csv`
              ).catch((err) =>
                setError(extractErrorMessage(err, "Could not download CSV"))
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-3.5 py-1.5 text-xs font-medium text-white shadow-[0_6px_18px_-4px_rgba(124,58,237,0.55)] transition hover:brightness-110"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6">
        {/* Top Metrics Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard
            label="Total responses"
            value={analytics.total_responses}
            hint="Persisted in database"
            accent="cobalt"
            icon={<Users className="h-4 w-4" />}
          />
          <MetricCard
            label="Completion rate"
            value={`${analytics.completion_rate}%`}
            hint={`${analytics.completed_responses} completed`}
            accent="emerald"
            icon={<CheckCircle2 className="h-4 w-4" />}
          />
          <MetricCard
            label="Last submission"
            value={
              analytics.last_submitted_at
                ? formatRelativeTime(analytics.last_submitted_at)
                : "No submissions yet"
            }
            hint={
              analytics.last_submitted_at
                ? formatDateTime(analytics.last_submitted_at)
                : "Waiting for first response"
            }
            icon={<Clock className="h-4 w-4" />}
          />
        </div>

        {/* Deterministic Insights Summary Trigger */}
        {analytics.total_responses > 0 && (
          <div className="mt-4 rounded-2xl border border-white/[0.1] bg-[#0D1020]/80 p-4 backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#F8FAFC]">
                <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Automated Response Summary</span>
              </div>
              <button
                type="button"
                onClick={() => void handleRunSummary()}
                className="rounded-xl border border-white/[0.12] bg-white/[0.06] px-3 py-1 text-xs font-medium text-[#E2E8F0] hover:bg-white/[0.12]"
              >
                Summarize database stats
              </button>
            </div>
            {summaryPoints && (
              <div className="mt-3 space-y-1.5 border-t border-white/[0.08] pt-3">
                {summaryNote && (
                  <p className="text-[11px] text-[#94A3B8]">{summaryNote}</p>
                )}
                <ul className="list-disc space-y-1 pl-4 text-xs text-[#E2E8F0]">
                  {summaryPoints.map((pt, i) => (
                    <li key={i}>{pt}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* View Tabs */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("summary")}
              className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                activeTab === "summary"
                  ? "border-[#8B5CF6] text-white"
                  : "border-transparent text-[#94A3B8] hover:text-white"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Summary</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("responses")}
              className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                activeTab === "responses"
                  ? "border-[#8B5CF6] text-white"
                  : "border-transparent text-[#94A3B8] hover:text-white"
              }`}
            >
              <Table2 className="h-4 w-4" />
              <span>Responses ({responses.length})</span>
            </button>
          </div>

          {activeTab === "responses" && responses.length > 0 && (
            <div className="relative mb-1.5 w-60">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter responses..."
                className="w-full rounded-xl border border-white/[0.12] bg-[#0B0E1D] py-1.5 pl-8 pr-3 text-xs text-white outline-none placeholder:text-[#64748B] focus:border-[#8B5CF6]"
              />
            </div>
          )}
        </div>

        {/* Tab Content */}
        {analytics.total_responses === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={<Inbox className="h-6 w-6" />}
              title="No responses yet"
              description="Share your published form link to start collecting submissions and viewing analytics here."
            />
          </div>
        ) : activeTab === "summary" ? (
          <div className="mt-6 space-y-4">
            {analytics.questions.map((stat, idx) => (
              <div
                key={stat.question_id}
                className="rounded-2xl border border-white/[0.1] bg-[#0D1020]/80 p-6 backdrop-blur-xl"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <QuestionTypeBadge type={stat.type} number={idx + 1} />
                    <h3 className="text-[15px] font-semibold text-[#F8FAFC]">
                      {stat.title}
                    </h3>
                  </div>
                  <Badge tone="neutral" className="tabular-nums">
                    {stat.total_answers}{" "}
                    {stat.total_answers === 1 ? "answer" : "answers"}
                  </Badge>
                </div>

                {/* Option bars */}
                {stat.option_counts.length > 0 && (
                  <div className="mt-4 space-y-2.5">
                    {stat.option_counts.map((opt) => (
                      <div key={opt.value}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-[#E2E8F0]">
                            {opt.label}
                          </span>
                          <span className="tabular-nums text-[#94A3B8]">
                            {opt.count} ({opt.percentage}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] transition-all duration-500"
                            style={{ width: `${opt.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* NPS Summary */}
                {stat.type === "nps" && (
                  <div className="mt-4 space-y-3">
                    <div className="grid grid-cols-4 gap-3 rounded-xl border border-white/[0.08] bg-white/[0.04] p-3 text-center">
                      <div>
                        <p className="text-[11px] uppercase text-[#94A3B8]">NPS</p>
                        <p className="text-lg font-semibold text-white">
                          {stat.nps_score ?? "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase text-emerald-300">
                          Promoters
                        </p>
                        <p className="text-lg font-semibold text-emerald-300">
                          {stat.promoters ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase text-amber-300">
                          Passives
                        </p>
                        <p className="text-lg font-semibold text-amber-300">
                          {stat.passives ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase text-rose-300">
                          Detractors
                        </p>
                        <p className="text-lg font-semibold text-rose-300">
                          {stat.detractors ?? 0}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Rating / Opinion Scale */}
                {(stat.type === "rating" || stat.type === "opinion_scale") && (
                  <div className="mt-4">
                    <div className="mb-4 flex items-center gap-2">
                      <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                      <span className="text-2xl font-semibold text-white">
                        {stat.average_rating ?? "—"}
                      </span>
                      <span className="text-xs text-[#94A3B8]">
                        average out of {stat.rating_scale ?? 5}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {stat.rating_distribution.map((bucket) => (
                        <div
                          key={bucket.rating}
                          className="flex items-center gap-3 text-xs"
                        >
                          <span className="w-8 font-medium text-[#CBD5E1]">
                            {bucket.rating}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                            <div
                              className="h-full rounded-full bg-amber-400 transition-all duration-500"
                              style={{ width: `${bucket.percentage}%` }}
                            />
                          </div>
                          <span className="w-16 text-right text-[#94A3B8]">
                            {bucket.count} ({bucket.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Number Summary */}
                {stat.type === "number" && (
                  <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-white/[0.08] bg-white/[0.04] p-3.5 text-center">
                    <div>
                      <p className="text-[11px] font-medium uppercase text-[#94A3B8]">
                        Min
                      </p>
                      <p className="mt-0.5 text-base font-semibold text-white">
                        {stat.min_number ?? "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase text-[#94A3B8]">
                        Average
                      </p>
                      <p className="mt-0.5 text-base font-semibold text-white">
                        {stat.average_number ?? "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase text-[#94A3B8]">
                        Max
                      </p>
                      <p className="mt-0.5 text-base font-semibold text-white">
                        {stat.max_number ?? "—"}
                      </p>
                    </div>
                  </div>
                )}

                {/* Sample values */}
                {stat.sample_values.length > 0 &&
                  stat.type !== "number" && (
                    <div className="mt-4 divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#080A16]/75">
                      {stat.sample_values.map((val, vIdx) => (
                        <div
                          key={vIdx}
                          className="px-3.5 py-2 text-sm text-[#E2E8F0]"
                        >
                          {String(val)}
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            ))}
          </div>
        ) : (
          /* Responses Table */
          <div className="mt-6 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0D1020]/80 backdrop-blur-xl">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-white/[0.03] text-xs font-semibold text-[#94A3B8]">
                    <th className="whitespace-nowrap px-4 py-3">Submitted</th>
                    {orderedQuestions.slice(0, 4).map((q) => (
                      <th
                        key={q.id}
                        className="max-w-[200px] truncate px-4 py-3"
                      >
                        {q.title}
                      </th>
                    ))}
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredResponses.length === 0 ? (
                    <tr>
                      <td
                        colSpan={Math.min(4, orderedQuestions.length) + 2}
                        className="px-4 py-10 text-center text-sm text-[#94A3B8]"
                      >
                        No responses match your current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredResponses.map((resp) => {
                    const ansMap = new Map(
                      resp.answers.map((a) => [a.question_id, a.answer_value])
                    );
                    return (
                      <tr
                        key={resp.id}
                        onClick={() => handleOpenResponseDetail(resp)}
                        className="cursor-pointer transition hover:bg-white/[0.04]"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-[#94A3B8]">
                          <span title={formatDateTime(resp.submitted_at)}>
                            {formatRelativeTime(resp.submitted_at)}
                          </span>{" "}
                          <span className="text-[#64748B]">
                            ({formatDateTime(resp.submitted_at)})
                          </span>
                        </td>
                        {orderedQuestions.slice(0, 4).map((q) => (
                          <td
                            key={q.id}
                            className="max-w-[200px] truncate px-4 py-3 text-sm text-[#F8FAFC]"
                          >
                            {formatAnswerDisplay(
                              questionMap.get(q.id),
                              ansMap.get(q.id)
                            )}
                          </td>
                        ))}
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleOpenResponseDetail(resp);
                            }}
                            className="text-xs font-medium text-[#38BDF8] hover:underline"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Individual Response Drawer with Next/Prev Navigation */}
      {selectedResponse && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Response details"
        >
          <div
            onClick={() => setSelectedResponse(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/[0.12] bg-[#0D1020]/95 shadow-2xl backdrop-blur-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Submission details
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  {formatDateTime(selectedResponse.submitted_at)} ·{" "}
                  {formatRelativeTime(selectedResponse.submitted_at)}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={selectedRespIndex <= 0}
                  onClick={() =>
                    void handleOpenResponseDetail(
                      filteredResponses[selectedRespIndex - 1]
                    )
                  }
                  aria-label="Previous submission"
                  className="rounded-lg p-1.5 text-[#CBD5E1] hover:bg-white/[0.08] disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={
                    selectedRespIndex === -1 ||
                    selectedRespIndex >= filteredResponses.length - 1
                  }
                  onClick={() =>
                    void handleOpenResponseDetail(
                      filteredResponses[selectedRespIndex + 1]
                    )
                  }
                  aria-label="Next submission"
                  className="rounded-lg p-1.5 text-[#CBD5E1] hover:bg-white/[0.08] disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedResponse(null)}
                  aria-label="Close response details"
                  className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/[0.08] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {loadingDetail ? (
                <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8B5CF6]" />
                  <span>Refreshing...</span>
                </div>
              ) : null}

              {orderedQuestions.map((q, idx) => {
                const match = selectedResponse.answers.find(
                  (a) => a.question_id === q.id
                );
                const val = match?.answer_value as
                  | { download_url?: string; filename?: string }
                  | undefined;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.04] p-4"
                  >
                    <div className="flex items-center gap-2">
                      <QuestionTypeBadge type={q.type} number={idx + 1} />
                      <p className="text-xs font-medium text-[#CBD5E1]">
                        {q.title}
                      </p>
                    </div>
                    {q.type === "file_upload" && val?.download_url ? (
                      <a
                        href={resolveBackendUrl(val.download_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#38BDF8] hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{val.filename || "Download uploaded file"}</span>
                      </a>
                    ) : (
                      <p className="mt-2 whitespace-pre-wrap text-sm font-medium text-white">
                        {formatAnswerDisplay(q, match?.answer_value)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
