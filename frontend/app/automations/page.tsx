"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  History,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useToast } from "@/components/common/ToastProvider";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Badge, Button, Card, EmptyState } from "@/components/ui";
import { extractErrorMessage } from "@/lib/api";
import { formatRelativeTime } from "@/lib/formatters";
import { formsService } from "@/services/formsService";
import { platformService } from "@/services/platformService";
import type {
  Automation,
  AutomationActionStep,
  AutomationExecution,
  Contact,
  ContactList,
  FormSummary,
} from "@/types/form";

export default function AutomationsPage() {
  const { showToast } = useToast();

  const [automations, setAutomations] = useState<Automation[]>([]);
  const [forms, setForms] = useState<FormSummary[]>([]);
  const [lists, setLists] = useState<ContactList[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [triggerType, setTriggerType] = useState<
    "form_submission" | "contact_created" | "scheduled_time"
  >("form_submission");
  const [triggerFormId, setTriggerFormId] = useState("");
  const [actionType, setActionType] =
    useState<AutomationActionStep["type"]>("internal_notification");
  const [actionParam, setActionParam] = useState("");
  const [saving, setSaving] = useState(false);

  const [runTarget, setRunTarget] = useState<Automation | null>(null);
  const [runContactId, setRunContactId] = useState("");
  const [runningManual, setRunningManual] = useState(false);

  const [selectedAuto, setSelectedAuto] = useState<Automation | null>(null);
  const [executions, setExecutions] = useState<AutomationExecution[]>([]);
  const [loadingExecs, setLoadingExecs] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [aData, fData, lData, cData] = await Promise.all([
        platformService.listAutomations(),
        formsService.listForms(),
        platformService.listContactLists(),
        platformService.listContacts(),
      ]);
      setAutomations(aData);
      setForms(fData);
      setLists(lData);
      setContacts(cData);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load automations"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!createOpen && !runTarget && !selectedAuto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (selectedAuto) setSelectedAuto(null);
      else if (runTarget) setRunTarget(null);
      else if (createOpen) setCreateOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [createOpen, runTarget, selectedAuto]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const actionConfig: Record<string, unknown> = {};
      if (actionType === "internal_notification") {
        actionConfig.message = actionParam || `Automation ${name} triggered`;
      } else if (actionType === "send_webhook") {
        actionConfig.url = actionParam;
      } else if (actionType === "add_to_list") {
        actionConfig.list_id = actionParam || lists[0]?.id || "";
      } else if (actionType === "update_contact") {
        actionConfig.add_tag = actionParam || "automated";
      } else if (actionType === "delay") {
        actionConfig.seconds = Number(actionParam || 1);
      }

      await platformService.createAutomation({
        name: name.trim(),
        description: description.trim() || null,
        enabled: true,
        trigger_type: triggerType,
        trigger_config:
          triggerType === "form_submission" && triggerFormId
            ? { form_id: triggerFormId }
            : {},
        actions: [{ type: actionType, config: actionConfig }],
      });
      setCreateOpen(false);
      setName("");
      setDescription("");
      setActionParam("");
      showToast("Automation created", "success");
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not create automation"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (auto: Automation) => {
    try {
      const updated = await platformService.updateAutomation(auto.id, {
        enabled: !auto.enabled,
      });
      setAutomations((prev) =>
        prev.map((a) => (a.id === auto.id ? updated : a))
      );
      showToast(
        updated.enabled ? "Automation enabled" : "Automation paused",
        "info"
      );
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to toggle automation"), "error");
    }
  };

  const executeManualRun = async (auto: Automation, contactId?: string) => {
    try {
      setRunningManual(true);
      const exec = await platformService.runAutomation(
        auto.id,
        contactId ? { manual_test: true, contact_id: contactId } : { manual_test: true }
      );
      showToast(
        `Executed (${exec.status})`,
        exec.status === "success" ? "success" : exec.status === "partial" ? "info" : "error"
      );
      setRunTarget(null);
      await loadData();
      if (selectedAuto?.id === auto.id) {
        await openExecutions(auto);
      }
    } catch (err) {
      showToast(extractErrorMessage(err, "Execution failed"), "error");
    } finally {
      setRunningManual(false);
    }
  };

  const handleRunNow = async (auto: Automation) => {
    const needsContact = auto.actions.some(
      (a) => a.type === "update_contact" || a.type === "add_to_list"
    );
    if (needsContact) {
      setRunTarget(auto);
      setRunContactId(contacts[0]?.id ?? "");
      return;
    }
    await executeManualRun(auto);
  };

  const openExecutions = async (auto: Automation) => {
    setSelectedAuto(auto);
    try {
      setLoadingExecs(true);
      const list = await platformService.listExecutions(auto.id);
      setExecutions(list);
    } finally {
      setLoadingExecs(false);
    }
  };

  const handleRetry = async (execId: string) => {
    try {
      const retried = await platformService.retryExecution(execId);
      setExecutions((prev) => [retried, ...prev]);
      showToast(`Retried (${retried.status})`, "info");
      await loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, "Retry failed"), "error");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await platformService.deleteAutomation(id);
      setAutomations((prev) => prev.filter((a) => a.id !== id));
      if (selectedAuto?.id === id) setSelectedAuto(null);
      showToast("Automation deleted", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not delete automation"), "error");
    }
  };

  return (
    <WorkspaceShell
      title="Automations"
      subtitle="Automate contact tagging, list assignments, and outgoing webhooks"
      badge={
        <span className="font-mono-tech tabular-nums rounded-[3px] border border-white/10 bg-[#0F0F13] px-2 py-0.5 text-[11px] font-medium text-[#CBD5E1]">
          {automations.length}
        </span>
      }
      headerActions={
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#F4F3EE] px-3.5 py-1.5 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create automation</span>
        </button>
      }
    >
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-5xl space-y-4">
            <div className="rounded-[6px] border border-white/[0.1] bg-[#0F0F13] px-4 py-3 text-xs text-[#A4A6B0]">
              Automations execute real local actions (Contact updates, List
              assignments, Webhooks, and Internal notification logs). Outbound
              email/SMS providers are not configured, so notification steps
              record safely in execution logs rather than faking external
              delivery.
            </div>

            {loading ? (
              <div className="flex items-center gap-2 py-12 text-sm text-[#8E9099]">
                <Loader2 className="h-4 w-4 animate-spin text-[#D4FF00]" />
                <span>Loading automations...</span>
              </div>
            ) : automations.length === 0 ? (
              <EmptyState
                icon={<Zap className="h-6 w-6" />}
                title="No automations yet"
                description="Trigger contact updates, list memberships, or outbound webhooks automatically when a form is submitted."
                primaryAction={
                  <Button
                    onClick={() => setCreateOpen(true)}
                    icon={<Plus className="h-4 w-4" />}
                  >
                    Create automation
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {automations.map((auto) => (
                  <Card
                    key={auto.id}
                    interactive
                    className="flex flex-wrap items-center justify-between gap-4 p-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-sm font-semibold text-[#F4F3EE]">
                          {auto.name}
                        </h3>
                        <Badge tone={auto.enabled ? "published" : "neutral"} dot>
                          {auto.enabled ? "Enabled" : "Paused"}
                        </Badge>
                        {auto.last_status && (
                          <Badge
                            tone={
                              auto.last_status === "success"
                                ? "success"
                                : auto.last_status === "partial"
                                ? "warning"
                                : "error"
                            }
                          >
                            Last: {auto.last_status}
                          </Badge>
                        )}
                      </div>
                      {auto.description && (
                        <p className="mt-1 text-xs text-[#8E9099]">
                          {auto.description}
                        </p>
                      )}
                      {/* Connected Trigger -> Actions Node Flow */}
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-mono-tech rounded-[3px] border border-[#2B59FF]/45 bg-[#2B59FF]/12 px-2 py-0.5 font-medium text-[#8BA8FF]">
                          TRIGGER: {auto.trigger_type}
                        </span>
                        <span className="text-[#64656F]">&rarr;</span>
                        {auto.actions.map((step, sIdx) => (
                          <React.Fragment key={sIdx}>
                            <span className="font-mono-tech rounded-[3px] border border-white/[0.12] bg-[#08080A] px-2 py-0.5 text-[#F4F3EE]">
                              {step.type}
                            </span>
                            {sIdx < auto.actions.length - 1 && (
                              <span className="text-[#64656F]">&rarr;</span>
                            )}
                          </React.Fragment>
                        ))}
                        <span className="font-mono-tech ml-2 text-[#7A7B86]">
                          · <span className="tabular-nums">{auto.execution_count}</span> run(s)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleToggle(auto)}
                        className="rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3 py-1.5 text-xs font-medium text-[#F4F3EE] transition hover:border-white/30"
                      >
                        {auto.enabled ? "Pause" : "Enable"}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRunNow(auto)}
                        className="inline-flex items-center gap-1 rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3 py-1.5 text-xs font-medium text-[#F4F3EE] transition hover:border-[#D4FF00]/60 hover:text-[#D4FF00]"
                      >
                        <Play className="h-3 w-3" />
                        <span>Run</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void openExecutions(auto)}
                        className="inline-flex items-center gap-1 rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3 py-1.5 text-xs font-medium text-[#F4F3EE] transition hover:border-white/30"
                      >
                        <History className="h-3 w-3" />
                        <span>Logs</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(auto.id)}
                        aria-label={`Delete ${auto.name}`}
                        className="rounded-[4px] p-1.5 text-[#8E9099] hover:bg-[#FF3D00]/15 hover:text-[#FF6B47]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>

      {/* Create Automation Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={() => setCreateOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <form
            onSubmit={handleCreate}
            className="relative z-10 max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-[6px] border border-white/[0.16] bg-[#0F0F13] p-5 sm:p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F4F3EE]">
                New Automation
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-[3px] p-1 text-[#8E9099] hover:bg-white/[0.08] hover:text-[#F4F3EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="font-mono-tech mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Send webhook on submission"
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
              />
            </div>

            <div>
              <label className="font-mono-tech mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                Trigger
              </label>
              <select
                value={triggerType}
                onChange={(e) =>
                  setTriggerType(
                    e.target.value as
                      | "form_submission"
                      | "contact_created"
                      | "scheduled_time"
                  )
                }
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE]"
              >
                <option value="form_submission">Form submission</option>
                <option value="contact_created">Contact created</option>
                <option value="scheduled_time">Manual / Scheduled</option>
              </select>
            </div>

            {triggerType === "form_submission" && (
              <div>
                <label className="font-mono-tech mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                  Filter by Form (optional)
                </label>
                <select
                  value={triggerFormId}
                  onChange={(e) => setTriggerFormId(e.target.value)}
                  className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE]"
                >
                  <option value="">Any form</option>
                  {forms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="font-mono-tech mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                Action
              </label>
              <select
                value={actionType}
                onChange={(e) =>
                  setActionType(e.target.value as AutomationActionStep["type"])
                }
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE]"
              >
                <option value="internal_notification">
                  Internal notification log
                </option>
                <option value="add_to_list">Add contact to list</option>
                <option value="update_contact">Tag contact</option>
                <option value="send_webhook">Send HTTP Webhook</option>
                <option value="delay">Delay (seconds)</option>
              </select>
            </div>

            <div>
              <label className="font-mono-tech mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                {actionType === "send_webhook"
                  ? "Webhook URL"
                  : actionType === "add_to_list"
                  ? "Target Contact List"
                  : actionType === "update_contact"
                  ? "Tag to apply"
                  : actionType === "delay"
                  ? "Delay seconds (max 2s inline)"
                  : "Notification message"}
              </label>
              {actionType === "add_to_list" ? (
                <select
                  value={actionParam}
                  onChange={(e) => setActionParam(e.target.value)}
                  className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE]"
                >
                  {lists.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={actionParam}
                  onChange={(e) => setActionParam(e.target.value)}
                  placeholder={
                    actionType === "send_webhook"
                      ? "https://webhook.site/..."
                      : "Enter value..."
                  }
                  className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                />
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-[4px] border border-white/[0.14] bg-[#15151B] px-4 py-2 text-xs font-medium text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold text-[#08080A] hover:bg-[#D4FF00]"
              >
                {saving ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manual Run Context Modal */}
      {runTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={() => setRunTarget(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="relative z-10 max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-[6px] border border-white/[0.16] bg-[#0F0F13] p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F4F3EE]">
                Run &ldquo;{runTarget.name}&rdquo;
              </h2>
              <button
                type="button"
                onClick={() => setRunTarget(null)}
                className="rounded-[3px] p-1 text-[#8E9099] hover:bg-white/[0.08] hover:text-[#F4F3EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#CBD5E1]">
              This automation includes contact actions. Select a contact for the test trigger context, or run without a contact to inspect partial/error handling.
            </p>
            <div>
              <label className="font-mono-tech mb-1 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#A4A6B0]">
                Test Contact Context
              </label>
              <select
                value={runContactId}
                onChange={(e) => setRunContactId(e.target.value)}
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE]"
              >
                <option value="">None (no contact provided)</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.email}
                    {c.first_name || c.last_name
                      ? ` (${[c.first_name, c.last_name].filter(Boolean).join(" ")})`
                      : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRunTarget(null)}
                className="rounded-[4px] border border-white/[0.14] bg-[#15151B] px-4 py-2 text-xs font-medium text-[#CBD5E1]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={runningManual}
                onClick={() => void executeManualRun(runTarget, runContactId || undefined)}
                className="rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold text-[#08080A] hover:bg-[#D4FF00] disabled:opacity-60"
              >
                {runningManual ? "Running..." : "Execute now"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Executions Drawer */}
      {selectedAuto && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={() => setSelectedAuto(null)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/[0.14] bg-[#0F0F13] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.09] px-5 py-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-[#F4F3EE]">
                  Execution History
                </h2>
                <p className="font-mono-tech text-[11px] text-[#7A7B86]">{selectedAuto.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAuto(null)}
                className="rounded-[3px] p-1 text-[#8E9099] hover:bg-white/[0.08] hover:text-[#F4F3EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {loadingExecs ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#D4FF00]" />
              ) : executions.length === 0 ? (
                <p className="text-xs text-[#8E9099]">No executions recorded yet.</p>
              ) : (
                executions.map((ex) => (
                  <div
                    key={ex.id}
                    className="rounded-[4px] border border-white/[0.1] bg-[#08080A] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono-tech rounded-[2px] px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          ex.status === "success"
                            ? "bg-[#00C47D]/15 text-[#00C47D]"
                            : ex.status === "partial"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-[#FF3D00]/15 text-[#FF6B47]"
                        }`}
                      >
                        {ex.status} · Attempt #{ex.attempts}
                      </span>
                      <span className="font-mono-tech text-[10px] text-[#7A7B86]">
                        {formatRelativeTime(ex.executed_at)}
                      </span>
                    </div>
                    {ex.error_message && (
                      <p className="mt-2 text-[#FF6B47]">{ex.error_message}</p>
                    )}
                    <div className="mt-2 space-y-1.5 text-[#CBD5E1]">
                      {ex.step_results.map((st, idx) => {
                        const stepStatus = String(st.status || "unknown");
                        const stepType = String(st.type || `step ${idx + 1}`);
                        return (
                          <div
                            key={idx}
                            className="flex items-start gap-2 rounded-[3px] border border-white/[0.08] bg-[#0F0F13] px-2.5 py-1.5"
                          >
                            <span
                              className={`font-mono-tech mt-0.5 shrink-0 rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                                stepStatus === "success"
                                  ? "bg-[#00C47D]/15 text-[#00C47D]"
                                  : "bg-[#FF3D00]/15 text-[#FF6B47]"
                              }`}
                            >
                              {stepStatus}
                            </span>
                            <div className="min-w-0">
                              <p className="font-medium text-[#F4F3EE]">
                                {stepType}
                              </p>
                              <p className="break-words text-[11px] text-[#8E9099]">
                                {String(st.detail || st.error || "")}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {ex.status !== "success" && (
                      <button
                        type="button"
                        onClick={() => void handleRetry(ex.id)}
                        className="mt-2 inline-flex items-center gap-1 rounded-[3px] border border-white/[0.14] bg-[#0F0F13] px-2.5 py-1 text-[11px] font-medium text-[#F4F3EE] hover:border-[#D4FF00]/60 hover:text-[#D4FF00]"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Retry</span>
                      </button>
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
