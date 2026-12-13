"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BarChart2, CheckCircle2, FileText, Layers, Loader2 } from "lucide-react";
import { useToast } from "@/components/common/ToastProvider";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Badge, Card, EmptyState, MetricCard } from "@/components/ui";
import { extractErrorMessage } from "@/lib/api";
import { formatRelativeTime } from "@/lib/formatters";
import { platformService } from "@/services/platformService";
import type { InsightsData } from "@/types/form";

export default function InsightsPage() {
  const { showToast } = useToast();
  const [days, setDays] = useState<number>(30);
  const [data, setData] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await platformService.getInsights({ days });
      setData(res);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load insights"), "error");
    } finally {
      setLoading(false);
    }
  }, [days, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const maxTrend = data
    ? Math.max(1, ...data.daily_trend.map((d) => d.count))
    : 1;

  return (
    <WorkspaceShell
      title="Insights"
      subtitle="Cross-form submission trends and real response analytics"
      headerActions={
        <select
          aria-label="Date window"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-[4px] border border-white/[0.14] bg-[#0F0F13] px-3 py-1.5 text-xs font-medium text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={0}>All time</option>
        </select>
      }
    >
      <div className="flex-1 overflow-y-auto p-4 sm:p-8">
        <div className="mx-auto max-w-7xl 2xl:max-w-[1400px] space-y-6">
          {loading || !data ? (
            <div className="flex items-center gap-2 py-12 text-sm text-[#8E9099]">
              <Loader2 className="h-4 w-4 animate-spin text-[#D4FF00]" />
              <span className="font-mono-tech text-xs uppercase tracking-[0.12em]">
                Calculating insights from database...
              </span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
                <MetricCard
                  label="Total forms"
                  value={data.total_forms}
                  icon={<Layers className="h-3.5 w-3.5" />}
                />
                <MetricCard
                  label="Published forms"
                  value={data.published_forms}
                  accent="emerald"
                  icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                />
                <MetricCard
                  label="Total submissions"
                  value={data.total_responses}
                  accent="cobalt"
                  icon={<FileText className="h-3.5 w-3.5" />}
                />
                <MetricCard
                  label="Completion rate"
                  value={`${data.average_completion_rate}%`}
                  accent="emerald"
                  icon={<BarChart2 className="h-3.5 w-3.5" />}
                />
              </div>

              <Card className="p-6">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <h2 className="font-display text-sm font-semibold tracking-tight text-[#F4F3EE]">
                    Submission Trend
                  </h2>
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#7A7B86]">
                    DAILY TELEMETRY
                  </span>
                </div>
                {data.daily_trend.length === 0 ? (
                  <div className="py-8">
                    <EmptyState
                      compact
                      icon={<BarChart2 className="h-5 w-5" />}
                      title="No submissions in this window"
                      description="Switch the date filter above or share a published form to view trends."
                    />
                  </div>
                ) : (
                  <div className="mt-5 overflow-x-auto pb-1">
                    <div className="flex h-44 min-w-[280px] items-end gap-2 border-b border-white/[0.1] pb-2">
                    {data.daily_trend.map((pt, i) => {
                      const heightPct = Math.max(
                        8,
                        Math.round((pt.count / maxTrend) * 100)
                      );
                      return (
                        <div
                          key={pt.date}
                          className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                          title={`${pt.date}: ${pt.count} submission(s)`}
                        >
                          <span className="font-mono-tech tabular-nums text-[10px] font-medium text-[#CBD5E1]">
                            {pt.count}
                          </span>
                          <div className="flex w-full flex-1 items-end justify-center">
                            <div
                              style={{ height: `${heightPct}%` }}
                              className={`w-full max-w-[32px] rounded-t-[2px] transition-all ${
                                i === data.daily_trend.length - 1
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

              <Card className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
                  <h2 className="font-display text-sm font-semibold tracking-tight text-[#F4F3EE]">
                    Form Performance Comparison
                  </h2>
                  <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#7A7B86]">
                    {data.form_comparison.length} FORMS
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="font-mono-tech border-b border-white/[0.08] bg-[#08080A] text-[10px] font-medium uppercase tracking-[0.14em] text-[#7A7B86]">
                        <th className="px-4 py-3">Form</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Responses</th>
                        <th className="px-4 py-3">Completion</th>
                        <th className="px-4 py-3">Last Submission</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {data.form_comparison.map((row) => (
                        <tr key={row.form_id} className="hover:bg-white/[0.03]">
                          <td className="px-4 py-3 font-medium text-[#F4F3EE]">
                            <Link
                              href={`/forms/${row.form_id}/results`}
                              className="hover:text-[#D4FF00]"
                            >
                              {row.title}
                            </Link>
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              tone={
                                row.status === "published" ? "published" : "draft"
                              }
                              dot
                            >
                              {row.status === "published" ? "Published" : "Draft"}
                            </Badge>
                          </td>
                          <td className="font-mono-tech tabular-nums px-4 py-3 text-xs text-[#F4F3EE]">
                            {row.total_responses}
                          </td>
                          <td className="font-mono-tech tabular-nums px-4 py-3 text-xs text-[#F4F3EE]">
                            {row.completion_rate}%
                          </td>
                          <td className="font-mono-tech px-4 py-3 text-xs text-[#8E9099]">
                            {row.last_submitted_at
                              ? formatRelativeTime(row.last_submitted_at)
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}
