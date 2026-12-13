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
          className="rounded-xl border border-[#E6E4DE] bg-white px-3 py-1.5 text-xs font-medium text-[#141413] shadow-2xs outline-none focus:border-[#141413]"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
          <option value={0}>All time</option>
        </select>
      }
    >
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-5xl space-y-6">
            {loading || !data ? (
              <div className="flex items-center gap-2 py-12 text-sm text-[#5E5E5E]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Calculating insights from database...</span>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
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

                {/* Daily Trend */}
                <Card className="p-6">
                  <h2 className="text-sm font-semibold text-[#141413]">
                    Submission Trend
                  </h2>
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
                    <div className="mt-5 flex h-44 items-end gap-2 border-b border-[#E6E4DE] pb-2">
                      {data.daily_trend.map((pt) => {
                        const heightPct = Math.max(
                          8,
                          Math.round((pt.count / maxTrend) * 100)
                        );
                        return (
                          <div
                            key={pt.date}
                            className="flex flex-1 flex-col items-center gap-1.5"
                            title={`${pt.date}: ${pt.count} submission(s)`}
                          >
                            <span className="tabular-nums text-[11px] font-medium text-[#585852]">
                              {pt.count}
                            </span>
                            <div
                              style={{ height: `${heightPct}%` }}
                              className="w-full max-w-[36px] rounded-t-md bg-[#0445AF] transition-all"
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

                {/* Form Comparison Table */}
                <Card className="overflow-hidden">
                  <div className="border-b border-[#F1F0EC] px-5 py-3.5">
                    <h2 className="text-sm font-semibold text-[#141413]">
                      Form Performance Comparison
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#E6E4DE] bg-[#FAF9F7] text-xs font-semibold text-[#585852]">
                          <th className="px-4 py-3">Form</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Responses</th>
                          <th className="px-4 py-3">Completion</th>
                          <th className="px-4 py-3">Last Submission</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F0EC]">
                        {data.form_comparison.map((row) => (
                          <tr key={row.form_id} className="hover:bg-[#FAF9F7]">
                            <td className="px-4 py-3 font-medium text-[#141413]">
                              <Link
                                href={`/forms/${row.form_id}/results`}
                                className="hover:text-[#0445AF] hover:underline"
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
                            <td className="tabular-nums px-4 py-3 text-sm text-[#141413]">
                              {row.total_responses}
                            </td>
                            <td className="tabular-nums px-4 py-3 text-sm text-[#141413]">
                              {row.completion_rate}%
                            </td>
                            <td className="px-4 py-3 text-xs text-[#86867F]">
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
