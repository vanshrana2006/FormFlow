"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, ShieldAlert, Trash2, UserPlus } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/components/common/ToastProvider";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { Badge, Card } from "@/components/ui";
import { extractErrorMessage } from "@/lib/api";
import { platformService } from "@/services/platformService";
import type { Workspace, WorkspaceMember } from "@/types/form";

export default function TeamPage() {
  const { showToast } = useToast();
  const { session, refreshSession } = useAuth();
  const isAdmin = session?.role === "owner" || session?.role === "admin";

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [wsName, setWsName] = useState("");
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);

  const [memberName, setMemberName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("editor");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [ws, mems] = await Promise.all([
        platformService.getWorkspace(),
        platformService.listMembers(),
      ]);
      setWorkspace(ws);
      setWsName(ws.name);
      setMembers(mems);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load team"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) return;
    try {
      const updated = await platformService.updateWorkspace(wsName.trim());
      setWorkspace(updated);
      await refreshSession();
      showToast("Workspace updated", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not update workspace"), "error");
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      const created = await platformService.addMember({
        name: memberName.trim(),
        email: memberEmail.trim(),
        role: memberRole,
      });
      setMembers((prev) => [...prev, created]);
      setMemberName("");
      setMemberEmail("");
      showToast("Team member added", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not add member"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (memberId: string, role: string) => {
    try {
      const updated = await platformService.updateMember(memberId, { role });
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m))
      );
      showToast("Role updated", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not update role"), "error");
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      await platformService.deleteMember(memberId);
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      showToast("Member removed", "info");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not remove member"), "error");
    }
  };

  return (
    <WorkspaceShell
      title="Workspace & Team"
      subtitle="Configure workspace identity, invite collaborators, and enforce RBAC roles"
      workspaceName={workspace?.name}
    >
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-3xl space-y-6">
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin text-[#D4FF00]" />
            ) : (
              <>
                {!isAdmin && (
                  <div className="flex items-start gap-2.5 rounded-[4px] border border-amber-400/35 bg-amber-500/12 px-4 py-3 text-xs text-amber-200">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <div>
                      <p className="font-semibold text-[#F4F3EE]">Read-only team access</p>
                      <p>
                        Your current role is <span className="font-medium capitalize text-[#F4F3EE]">{session?.role ?? "member"}</span>. Only workspace owners and admins can rename the workspace or manage team members.
                      </p>
                    </div>
                  </div>
                )}

                <form
                  onSubmit={handleSaveWorkspace}
                  className="rounded-[6px] border border-white/[0.1] bg-[#0F0F13] p-5"
                >
                  <h2 className="font-display text-sm font-semibold text-[#F4F3EE]">
                    Workspace Profile
                  </h2>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      required
                      disabled={!isAdmin}
                      value={wsName}
                      onChange={(e) => setWsName(e.target.value)}
                      className="min-w-0 flex-1 rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00] disabled:text-[#7A7B86]"
                    />
                    <button
                      type="submit"
                      disabled={!isAdmin}
                      className="rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Save name
                    </button>
                  </div>
                </form>

                <form
                  onSubmit={handleAddMember}
                  className="rounded-[6px] border border-white/[0.1] bg-[#0F0F13] p-5"
                >
                  <h2 className="font-display text-sm font-semibold text-[#F4F3EE]">
                    Add Team Member
                  </h2>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                    <input
                      type="text"
                      required
                      disabled={!isAdmin}
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      placeholder="Full name"
                      className="rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00] disabled:opacity-60"
                    />
                    <input
                      type="email"
                      required
                      disabled={!isAdmin}
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      placeholder="Email"
                      className="rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00] disabled:opacity-60"
                    />
                    <select
                      disabled={!isAdmin}
                      value={memberRole}
                      onChange={(e) => setMemberRole(e.target.value)}
                      className="rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] disabled:opacity-60"
                    >
                      <option value="admin">Admin</option>
                      <option value="editor">Editor</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <button
                      type="submit"
                      disabled={saving || !isAdmin}
                      className="inline-flex items-center justify-center gap-1.5 rounded-[4px] bg-[#F4F3EE] px-3 py-2 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </form>

                <Card className="overflow-hidden">
                  <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
                    <h2 className="font-display text-sm font-semibold text-[#F4F3EE]">
                      Team Members
                    </h2>
                    <Badge tone="neutral" className="tabular-nums">
                      {members.length}
                    </Badge>
                  </div>
                  <div className="divide-y divide-white/[0.06]">
                    {members.map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#F4F3EE]">
                            {m.name}
                          </p>
                          <p className="font-mono-tech truncate text-[11px] text-[#7A7B86]">{m.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            disabled={!isAdmin || m.role === "owner"}
                            value={m.role}
                            onChange={(e) =>
                              void handleRoleChange(m.id, e.target.value)
                            }
                            aria-label={`Role for ${m.name}`}
                            className="rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-1 text-xs capitalize text-[#F4F3EE] disabled:text-[#7A7B86]"
                          >
                            <option value="owner">Owner</option>
                            <option value="admin">Admin</option>
                            <option value="editor">Editor</option>
                            <option value="viewer">Viewer</option>
                          </select>
                          {isAdmin && m.role !== "owner" && (
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(m.id)}
                              aria-label={`Remove ${m.name}`}
                              className="rounded-[3px] p-1 text-[#8E9099] hover:bg-[#FF3D00]/15 hover:text-[#FF6B47]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </>
            )}
          </div>
        </div>
    </WorkspaceShell>
  );
}
