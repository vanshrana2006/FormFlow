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
import { FormFlowMark } from "@/components/common/FormFlowLogo";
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
    <div className="flex min-h-[100dvh] flex-col bg-cosmos text-[#F4F3EE]">
      {/* Top Header */}
      <header className="glass-header sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-white/[0.09] px-3 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <Link
            href="/dashboard"
            aria-label="Back to workspace"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-[#8E9099] transition hover:bg-white/[0.08] hover:text-[#F4F3EE]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard"
            aria-label="FormFlow Studio"
            className="group hidden shrink-0 sm:inline-flex"
          >
            <FormFlowMark size="sm" surface="dark" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display truncate text-sm font-semibold text-[#F4F3EE]">
                {form.title}
              </h1>
              <Badge tone={form.status === "published" ? "published" : "draft"} dot>
                {form.status === "published" ? "Published" : "Draft"}
              </Badge>
            </div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#7A7B86]">
              Results &amp; Analytics
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => void loadData(true)}
            title="Refresh responses"
            aria-label="Refresh responses"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/[0.14] bg-[#0F0F13] px-2 sm:px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] transition hover:border-white/30 hover:text-[#F4F3EE]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <Link
            href={`/forms/${form.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/[0.14] bg-[#0F0F13] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition hover:border-white/30 hover:text-[#F4F3EE]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span className="sm:hidden">Edit</span>
            <span className="hidden sm:inline">Edit form</span>
          </Link>

          {form.status === "published" && form.share_id && (
            <Link
              href={`/form/${form.share_id}`}
              target="_blank"
              className="hidden items-center gap-1.5 rounded-[4px] border border-white/[0.14] bg-[#0F0F13] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition hover:border-white/30 hover:text-[#F4F3EE] sm:inline-flex"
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
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#F4F3EE] px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00]"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="sm:hidden">CSV</span>
            <span className="hidden sm:inline">Export CSV</span>
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl 2xl:max-w-7xl flex-1 p-4 sm:p-6">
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
          <div className="mt-4 rounded-[6px] border border-white/[0.1] bg-[#0F0F13] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#F4F3EE]">
                <Sparkles className="h-3.5 w-3.5 text-[#D4FF00]" />
                <span className="font-display">Automated Response Summary</span>
              </div>
              <button
                type="button"
                onClick={() => void handleRunSummary()}
                className="rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3 py-1 text-xs font-medium text-[#CBD5E1] transition hover:border-[#D4FF00]/60 hover:text-[#D4FF00]"
              >
                Summarize database stats
              </button>
            </div>
            {summaryPoints && (
              <div className="mt-3 space-y-1.5 border-t border-white/[0.08] pt-3">
                {summaryNote && (
                  <p className="font-mono-tech text-[11px] text-[#7A7B86]">{summaryNote}</p>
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
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("summary")}
              className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition ${
                activeTab === "summary"
                  ? "border-[#D4FF00] text-[#F4F3EE]"
                  : "border-transparent text-[#8E9099] hover:text-[#F4F3EE]"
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
                  ? "border-[#D4FF00] text-[#F4F3EE]"
                  : "border-transparent text-[#8E9099] hover:text-[#F4F3EE]"
              }`}
            >
              <Table2 className="h-4 w-4" />
              <span>Responses ({responses.length})</span>
            </button>
          </div>

          {activeTab === "responses" && responses.length > 0 && (
            <div className="relative mb-1.5 w-60">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64656F]" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filter responses..."
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#0F0F13] py-1.5 pl-8 pr-3 text-xs text-[#F4F3EE] outline-none placeholder:text-[#64656F] focus:border-[#D4FF00]"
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
                className="rounded-[6px] border border-white/[0.1] bg-[#0F0F13] p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <QuestionTypeBadge type={stat.type} number={idx + 1} />
                    <h3 className="font-display text-[15px] font-semibold text-[#F4F3EE]">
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
                    {stat.option_counts.map((opt, optIdx) => (
                      <div key={opt.value}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-[#E2E8F0]">
                            {opt.label}
                          </span>
                          <span className="font-mono-tech tabular-nums text-[#8E9099]">
                            {opt.count} ({opt.percentage}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[#08080A] ring-1 ring-white/[0.06]">
                          <div
                            className={`h-full rounded-[1px] transition-all duration-500 ${
                              optIdx === 0 ? "bg-[#D4FF00]" : "bg-[#2B59FF]"
                            }`}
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
                    <div className="grid grid-cols-4 gap-3 rounded-[4px] border border-white/[0.08] bg-[#08080A] p-3 text-center">
                      <div>
                        <p className="font-mono-tech text-[10px] uppercase text-[#8E9099]">NPS</p>
                        <p className="font-display text-lg font-semibold text-[#F4F3EE]">
                          {stat.nps_score ?? "—"}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono-tech text-[10px] uppercase text-[#00C47D]">
                          Promoters
                        </p>
                        <p className="font-display text-lg font-semibold text-[#00C47D]">
                          {stat.promoters ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono-tech text-[10px] uppercase text-amber-300">
                          Passives
                        </p>
                        <p className="font-display text-lg font-semibold text-amber-300">
                          {stat.passives ?? 0}
                        </p>
                      </div>
                      <div>
                        <p className="font-mono-tech text-[10px] uppercase text-[#FF6B47]">
                          Detractors
                        </p>
                        <p className="font-display text-lg font-semibold text-[#FF6B47]">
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
                      <Star className="h-5 w-5 fill-[#D4FF00] text-[#D4FF00]" />
                      <span className="font-display text-2xl font-semibold text-[#F4F3EE]">
                        {stat.average_rating ?? "—"}
                      </span>
                      <span className="font-mono-tech text-xs text-[#8E9099]">
                        average out of {stat.rating_scale ?? 5}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {stat.rating_distribution.map((bucket) => (
                        <div
                          key={bucket.rating}
                          className="flex items-center gap-3 text-xs"
                        >
                          <span className="font-mono-tech w-8 font-medium text-[#CBD5E1]">
                            {bucket.rating}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-[2px] bg-[#08080A] ring-1 ring-white/[0.06]">
                            <div
                              className="h-full rounded-[1px] bg-[#D4FF00] transition-all duration-500"
                              style={{ width: `${bucket.percentage}%` }}
                            />
                          </div>
                          <span className="font-mono-tech w-16 text-right text-[#8E9099]">
                            {bucket.count} ({bucket.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Number Summary */}
                {stat.type === "number" && (
                  <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 rounded-[4px] border border-white/[0.08] bg-[#08080A] p-2.5 sm:p-3.5 text-center">
                    <div>
                      <p className="font-mono-tech text-[10px] font-medium uppercase text-[#8E9099]">
                        Min
                      </p>
                      <p className="font-display mt-0.5 text-base font-semibold text-[#F4F3EE]">
                        {stat.min_number ?? "—"}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono-tech text-[10px] font-medium uppercase text-[#8E9099]">
                        Average
                      </p>
                      <p className="font-display mt-0.5 text-base font-semibold text-[#F4F3EE]">
                        {stat.average_number ?? "—"}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono-tech text-[10px] font-medium uppercase text-[#8E9099]">
                        Max
                      </p>
                      <p className="font-display mt-0.5 text-base font-semibold text-[#F4F3EE]">
                        {stat.max_number ?? "—"}
                      </p>
                    </div>
                  </div>
                )}

                {/* Sample values */}
                {stat.sample_values.length > 0 &&
                  stat.type !== "number" && (
                    <div className="mt-4 divide-y divide-white/[0.06] rounded-[4px] border border-white/[0.08] bg-[#08080A]">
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
          <div className="mt-6 overflow-hidden rounded-[6px] border border-white/[0.1] bg-[#0F0F13]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="font-mono-tech border-b border-white/[0.08] bg-[#08080A] text-[10px] font-medium uppercase tracking-[0.12em] text-[#7A7B86]">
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
                        className="px-4 py-10 text-center text-sm text-[#8E9099]"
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
                        className="cursor-pointer transition hover:bg-white/[0.03]"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-[#8E9099]">
                          <span title={formatDateTime(resp.submitted_at)}>
                            {formatRelativeTime(resp.submitted_at)}
                          </span>{" "}
                          <span className="font-mono-tech hidden text-[10px] text-[#64656F] sm:inline">
                            ({formatDateTime(resp.submitted_at)})
                          </span>
                        </td>
                        {orderedQuestions.slice(0, 4).map((q) => (
                          <td
                            key={q.id}
                            className="max-w-[200px] truncate px-4 py-3 text-sm text-[#F4F3EE]"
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
                            className="font-mono-tech text-xs font-medium text-[#2B59FF] hover:text-[#D4FF00]"
                          >
                            View &rarr;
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
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/[0.14] bg-[#0F0F13] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.09] px-5 py-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#F4F3EE]">
                  Submission details
                </h2>
                <p className="font-mono-tech text-[11px] text-[#7A7B86]">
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
                  className="rounded-[3px] p-1.5 text-[#CBD5E1] hover:bg-white/[0.08] disabled:opacity-30"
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
                  className="rounded-[3px] p-1.5 text-[#CBD5E1] hover:bg-white/[0.08] disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedResponse(null)}
                  aria-label="Close response details"
                  className="rounded-[3px] p-1.5 text-[#8E9099] hover:bg-white/[0.08] hover:text-[#F4F3EE]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {loadingDetail ? (
                <div className="flex items-center gap-2 text-xs text-[#8E9099]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4FF00]" />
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
                    className="rounded-[4px] border border-white/[0.08] bg-[#08080A] p-4"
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
                        className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#2B59FF] hover:text-[#D4FF00]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{val.filename || "Download uploaded file"}</span>
                      </a>
                    ) : (
                      <p className="mt-2 whitespace-pre-wrap text-sm font-medium text-[#F4F3EE]">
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
