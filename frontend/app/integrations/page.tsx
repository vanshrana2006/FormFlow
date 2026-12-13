"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  History,
  Loader2,
  Play,
  Plug,
  X,
} from "lucide-react";
import { useToast } from "@/components/common/ToastProvider";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Badge, Button, Card } from "@/components/ui";
import { extractErrorMessage } from "@/lib/api";
import { formatRelativeTime } from "@/lib/formatters";
import { platformService } from "@/services/platformService";
import type { Integration, IntegrationLog } from "@/types/form";

export default function IntegrationsPage() {
  const { showToast } = useToast();

  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);

  const [configTarget, setConfigTarget] = useState<Integration | null>(null);
  const [urlVal, setUrlVal] = useState("");
  const [methodVal, setMethodVal] = useState("POST");
  const [headersJson, setHeadersJson] = useState("{}");
  const [secretVal, setSecretVal] = useState("");
  const [instanceUrl, setInstanceUrl] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [saving, setSaving] = useState(false);

  const [logsTarget, setLogsTarget] = useState<Integration | null>(null);
  const [logs, setLogs] = useState<IntegrationLog[]>([]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await platformService.listIntegrations();
      setIntegrations(data);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load integrations"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!configTarget && !logsTarget) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (logsTarget) setLogsTarget(null);
      else if (configTarget) setConfigTarget(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [configTarget, logsTarget]);

  const openConfigure = (integ: Integration) => {
    setConfigTarget(integ);
    setUrlVal(String(integ.config?.url || ""));
    setMethodVal(String(integ.config?.method || "POST").toUpperCase());
    const rawHeaders = integ.config?.headers;
    setHeadersJson(
      rawHeaders && typeof rawHeaders === "object"
        ? JSON.stringify(rawHeaders, null, 2)
        : "{}"
    );
    setInstanceUrl(String(integ.config?.instance_url || ""));
    setSecretVal("");
    setEnabled(integ.enabled);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configTarget) return;
    try {
      setSaving(true);
      const nextConfig: Record<string, unknown> = { ...configTarget.config };
      if (
        configTarget.provider === "webhook" ||
        configTarget.provider === "rest_api"
      ) {
        const trimmedUrl = urlVal.trim();
        if (trimmedUrl && !/^https?:\/\/.+/i.test(trimmedUrl)) {
          showToast("Endpoint URL must start with http:// or https://", "error");
          setSaving(false);
          return;
        }
        nextConfig.url = trimmedUrl;
        if (configTarget.provider === "rest_api") {
          nextConfig.method = methodVal;
        }
        try {
          const parsedHeaders = JSON.parse(headersJson.trim() || "{}");
          if (
            !parsedHeaders ||
            typeof parsedHeaders !== "object" ||
            Array.isArray(parsedHeaders)
          ) {
            showToast("Custom headers must be a JSON object", "error");
            setSaving(false);
            return;
          }
          nextConfig.headers = parsedHeaders;
        } catch {
          showToast("Custom headers must be valid JSON", "error");
          setSaving(false);
          return;
        }
      }
      if (configTarget.provider === "salesforce") {
        const trimmedInstance = instanceUrl.trim();
        if (trimmedInstance && !/^https?:\/\/.+/i.test(trimmedInstance)) {
          showToast(
            "Salesforce Instance URL must start with http:// or https://",
            "error"
          );
          setSaving(false);
          return;
        }
        nextConfig.instance_url = trimmedInstance;
      }

      const updated = await platformService.updateIntegration(configTarget.id, {
        config: nextConfig,
        credentials: secretVal.trim() ? { api_key: secretVal.trim() } : undefined,
        enabled,
      });
      setIntegrations((prev) =>
        prev.map((i) => (i.id === updated.id ? updated : i))
      );
      setConfigTarget(null);
      showToast("Integration settings saved", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to save integration"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (integ: Integration) => {
    try {
      const log = await platformService.testIntegration(integ.id);
      showToast(
        log.status === "success"
          ? "Test delivery succeeded"
          : log.error_message || "Test failed",
        log.status === "success" ? "success" : "error"
      );
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, "Test failed"), "error");
    }
  };

  const openLogs = async (integ: Integration) => {
    setLogsTarget(integ);
    const data = await platformService.listIntegrationLogs(integ.id);
    setLogs(data);
  };

  return (
    <WorkspaceShell
      title="Integrations"
      subtitle="Connect outbound webhooks, custom REST endpoints, and CRM credentials"
    >
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-5xl space-y-5">
            {loading ? (
              <div className="flex items-center gap-2 py-12 text-sm text-[#CBD5E1]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Loading integrations...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {integrations.map((integ) => (
                  <Card
                    key={integ.id}
                    interactive
                    className="flex flex-col justify-between p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.07] text-[#F8FAFC]">
                            <Plug className="h-4 w-4" />
                          </div>
                          <div>
                            <h2 className="text-sm font-semibold text-[#F8FAFC]">
                              {integ.name}
                            </h2>
                            <p className="text-xs capitalize text-[#94A3B8]">
                              {integ.provider.replace("_", " ")}
                            </p>
                          </div>
                        </div>
                        <Badge
                          tone={
                            integ.status === "configured"
                              ? "success"
                              : integ.status === "error"
                              ? "error"
                              : "neutral"
                          }
                          dot
                        >
                          {integ.status === "unconfigured"
                            ? "Unconfigured"
                            : integ.status}
                        </Badge>
                      </div>

                      <p className="mt-3 text-xs text-[#CBD5E1]">
                        {integ.requires_external_credentials &&
                        !integ.has_credentials
                          ? "External API credentials are required before live syncing can run."
                          : integ.config?.url
                          ? `Target URL: ${String(integ.config.url)}`
                          : "Ready to configure endpoint & delivery settings."}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-3.5">
                      <span className="text-xs text-[#94A3B8]">
                        {integ.enabled ? "Auto-dispatch ON" : "Auto-dispatch OFF"}
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => void openLogs(integ)}
                          icon={<History className="h-3 w-3" />}
                        >
                          Logs
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => void handleTest(integ)}
                          icon={<Play className="h-3 w-3" />}
                        >
                          Test
                        </Button>
                        <Button
                          variant="primary"
                          size="xs"
                          onClick={() => openConfigure(integ)}
                        >
                          Configure
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

      {/* Configure Modal */}
      {configTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={() => setConfigTarget(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-[1px]"
          />
          <form
            noValidate
            onSubmit={handleSave}
            className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-white/[0.1] bg-[#0D1020] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Configure {configTarget.name}
              </h2>
              <button
                type="button"
                onClick={() => setConfigTarget(null)}
                className="rounded p-1 text-[#94A3B8] hover:bg-white/[0.08]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(configTarget.provider === "webhook" ||
              configTarget.provider === "rest_api") && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                    Destination URL
                  </label>
                  <input
                    type="url"
                    value={urlVal}
                    onChange={(e) => setUrlVal(e.target.value)}
                    placeholder="https://example.com/webhooks/formflow"
                    className="w-full rounded-lg border border-white/[0.1] px-3 py-2 text-sm"
                  />
                </div>
                {configTarget.provider === "rest_api" && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                      HTTP Method
                    </label>
                    <select
                      value={methodVal}
                      onChange={(e) => setMethodVal(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.1] bg-[#0D1020] px-3 py-2 text-sm"
                    >
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="PATCH">PATCH</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                    Custom Headers (JSON)
                  </label>
                  <textarea
                    rows={3}
                    value={headersJson}
                    onChange={(e) => setHeadersJson(e.target.value)}
                    placeholder={'{\n  "X-Custom-Source": "formflow"\n}'}
                    className="w-full rounded-lg border border-white/[0.1] px-3 py-2 font-mono text-xs"
                  />
                </div>
              </>
            )}

            {configTarget.provider === "salesforce" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                  Salesforce Instance URL
                </label>
                <input
                  type="url"
                  value={instanceUrl}
                  onChange={(e) => setInstanceUrl(e.target.value)}
                  placeholder="https://your-instance.my.salesforce.com"
                  className="w-full rounded-lg border border-white/[0.1] px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-[#CBD5E1]">
                API Key / Bearer Token (stored encrypted server-side)
              </label>
              <input
                type="password"
                value={secretVal}
                onChange={(e) => setSecretVal(e.target.value)}
                placeholder={
                  configTarget.has_credentials
                    ? "•••••••• (leave blank to keep existing)"
                    : "Enter token or leave blank"
                }
                className="w-full rounded-lg border border-white/[0.1] px-3 py-2 text-sm"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#F8FAFC]">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 accent-[#191919]"
              />
              <span>Dispatch submissions to this integration</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfigTarget(null)}
                className="rounded-lg border border-white/[0.1] px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Logs Drawer */}
      {logsTarget && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={() => setLogsTarget(null)}
            className="fixed inset-0 bg-black/70 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#0D1020] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.1] px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[#F8FAFC]">
                  Delivery Logs
                </h2>
                <p className="text-xs text-[#94A3B8]">{logsTarget.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setLogsTarget(null)}
                className="rounded p-1 text-[#94A3B8] hover:bg-white/[0.08]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {logs.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">No delivery logs yet.</p>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-white/[0.1] bg-[#0B0E1D] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          log.status === "success"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {log.status} {log.http_status ? `(${log.http_status})` : ""}
                      </span>
                      <span className="text-[#94A3B8]">
                        {formatRelativeTime(log.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 font-medium text-[#F8FAFC]">
                      Event: {log.event_type}
                    </p>
                    {log.error_message && (
                      <p className="mt-1 text-rose-400">{log.error_message}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      )}
    </WorkspaceShell>
  );
}
