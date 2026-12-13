"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart2,
  Compass,
  Contact,
  FolderKanban,
  Home,
  KeyRound,
  Layers,
  LayoutTemplate,
  Loader2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Plus,
  Settings,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useToast } from "@/components/common/ToastProvider";
import { extractErrorMessage } from "@/lib/api";
import { authService } from "@/services/authService";

interface WorkspaceSidebarProps {
  onCreateForm?: () => void;
  formCount?: number;
  workspaceName?: string;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}

const NAV_ITEMS = [
  { href: "/overview", label: "Overview", icon: Home, group: "WORKSPACE" },
  { href: "/dashboard", label: "Forms", icon: FolderKanban, group: "WORKSPACE" },
  { href: "/insights", label: "Insights", icon: BarChart2, group: "WORKSPACE" },
  { href: "/contacts", label: "Contacts", icon: Contact, group: "AUDIENCE" },
  { href: "/automations", label: "Automations", icon: Zap, group: "AUDIENCE" },
  { href: "/pages", label: "Landing Pages", icon: LayoutTemplate, group: "AUDIENCE" },
  { href: "/integrations", label: "Integrations", icon: Plug, group: "SETTINGS" },
  { href: "/team", label: "Workspace & Team", icon: Users, group: "SETTINGS" },
] as const;

export function WorkspaceSidebar({
  onCreateForm,
  formCount,
  workspaceName,
  collapsed = false,
  onToggleCollapse,
  onNavigate,
}: WorkspaceSidebarProps) {
  const pathname = usePathname();
  const { session, setSession, logout } = useAuth();
  const { showToast } = useToast();

  const [accountOpen, setAccountOpen] = useState(false);
  const [profileName, setProfileName] = useState(session?.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

  useEffect(() => {
    if (!accountOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [accountOpen]);

  const displayWorkspace =
    workspaceName || session?.workspace_name || "Workspace";
  const displayUser = session?.name || "Account";
  const displayRole = session?.role || "member";

  const groups = ["WORKSPACE", "AUDIENCE", "SETTINGS"] as const;

  const openAccountModal = () => {
    setProfileName(session?.name || "");
    setCurrentPassword("");
    setNewPassword("");
    setAccountOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) return;
    try {
      setSavingAccount(true);
      const updated = await authService.updateProfile(profileName.trim());
      setSession((prev) => (prev ? { ...prev, name: updated.name } : updated));
      showToast("Profile updated", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not update profile"), "error");
    } finally {
      setSavingAccount(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingAccount(true);
      await authService.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      showToast("Password changed successfully", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not change password"), "error");
    } finally {
      setSavingAccount(false);
    }
  };

  return (
    <>
      <aside
        className={`flex h-full shrink-0 flex-col border-r border-white/[0.08] bg-[#070914]/95 backdrop-blur-2xl transition-[width] duration-200 ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        {/* Brand Header */}
        <div
          className={`flex h-15 items-center border-b border-white/[0.08] ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <Link
            href="/dashboard"
            onClick={onNavigate}
            title="FormFlow Studio"
            className="group flex items-center gap-2.5"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-gradient-to-br from-[#7C3AED] to-[#3B82F6] text-white shadow-[0_0_20px_-4px_rgba(124,58,237,0.65)] transition group-hover:scale-[1.04]">
              <Layers className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div>
                <span className="block text-[15px] font-semibold leading-none tracking-tight text-[#F8FAFC]">
                  FormFlow
                </span>
                <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-wider text-[#94A3B8]">
                  3D Studio
                </span>
              </div>
            )}
          </Link>

          {!collapsed && onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-white/[0.08] hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Primary Create CTA */}
        <div className={`pb-2 pt-3.5 ${collapsed ? "px-2.5" : "px-3.5"}`}>
          {onCreateForm ? (
            <button
              type="button"
              onClick={onCreateForm}
              title="Create new form"
              aria-label="Create new form"
              className={`flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-gradient-to-r from-[#7C3AED] via-[#6366F1] to-[#3B82F6] py-2.5 text-[13px] font-medium text-white shadow-[0_8px_22px_-6px_rgba(124,58,237,0.55)] transition hover:brightness-110 active:scale-[0.985] ${
                collapsed ? "px-0" : "px-3.5"
              }`}
            >
              <Plus className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Create new form</span>}
            </button>
          ) : (
            <Link
              href="/dashboard"
              onClick={onNavigate}
              title="New form"
              className={`flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-gradient-to-r from-[#7C3AED] via-[#6366F1] to-[#3B82F6] py-2.5 text-[13px] font-medium text-white shadow-[0_8px_22px_-6px_rgba(124,58,237,0.55)] transition hover:brightness-110 ${
                collapsed ? "px-0" : "px-3.5"
              }`}
            >
              <Plus className="h-4 w-4 shrink-0" />
              {!collapsed && <span>New form</span>}
            </Link>
          )}

          {collapsed && onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="mt-2 flex w-full items-center justify-center rounded-lg py-1.5 text-[#94A3B8] transition hover:bg-white/[0.08] hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav
          className={`flex-1 overflow-y-auto py-2 ${collapsed ? "px-2" : "px-3"}`}
          aria-label="Workspace"
        >
          {groups.map((group) => (
            <div key={group} className="mb-4">
              {!collapsed && (
                <div className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
                  {group}
                </div>
              )}
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard" || pathname.startsWith("/forms/")
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={`group relative flex w-full items-center rounded-xl py-2 text-[13px] font-medium transition ${
                        collapsed
                          ? "justify-center px-2"
                          : "justify-between px-2.5"
                      } ${
                        active
                          ? "bg-[#8B5CF6]/18 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.35)]"
                          : "text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#F8FAFC]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 transition ${
                            active
                              ? "text-[#38BDF8]"
                              : "text-[#64748B] group-hover:text-[#CBD5E1]"
                          }`}
                        />
                        {!collapsed && <span>{item.label}</span>}
                      </span>
                      {!collapsed &&
                        item.href === "/dashboard" &&
                        typeof formCount === "number" && (
                          <span className="tabular-nums rounded-full border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[11px] font-semibold text-[#CBD5E1]">
                            {formCount}
                          </span>
                        )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Direct shortcut back to 3D Universe */}
          <div className="mt-2 border-t border-white/[0.07] pt-3">
            <Link
              href="/"
              onClick={onNavigate}
              title="3D Universe"
              className={`group flex items-center rounded-xl py-2 text-xs font-medium text-[#94A3B8] transition hover:bg-white/[0.05] hover:text-[#38BDF8] ${
                collapsed ? "justify-center px-2" : "gap-2.5 px-2.5"
              }`}
            >
              <Compass className="h-4 w-4 shrink-0 text-[#8B5CF6] group-hover:text-[#38BDF8]" />
              {!collapsed && <span>3D Universe</span>}
            </Link>
          </div>
        </nav>

        {/* Authenticated User Profile Footer */}
        <div className="border-t border-white/[0.08] p-2.5">
          {collapsed ? (
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={openAccountModal}
                title={`${displayUser} · Account settings`}
                aria-label="Account settings"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-[#7C3AED] to-[#2563EB] text-xs font-semibold text-white transition hover:opacity-90"
              >
                {displayUser.slice(0, 2).toUpperCase()}
              </button>
              {session && (
                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-rose-500/15 hover:text-rose-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-2">
              <button
                type="button"
                onClick={openAccountModal}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                title="Account settings"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-gradient-to-br from-[#7C3AED] to-[#2563EB] text-xs font-semibold text-white">
                  {displayUser.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#F8FAFC]">
                    {displayUser}
                  </p>
                  <p className="truncate text-[11px] text-[#94A3B8]">
                    {displayWorkspace} ·{" "}
                    <span className="capitalize">{displayRole}</span>
                  </p>
                </div>
              </button>
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={openAccountModal}
                  aria-label="Account settings"
                  title="Account settings"
                  className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-white/[0.08] hover:text-white"
                >
                  <Settings className="h-3.5 w-3.5" />
                </button>
                {session && (
                  <button
                    type="button"
                    onClick={() => void logout()}
                    title="Sign out"
                    aria-label="Sign out"
                    className="rounded-lg p-1.5 text-[#94A3B8] transition hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Account & Password Modal */}
      {accountOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Account settings"
        >
          <div
            onClick={() => setAccountOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-md space-y-5 rounded-2xl border border-white/[0.14] bg-[#0D1020]/95 p-6 shadow-2xl backdrop-blur-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#F8FAFC]">
                  Account Settings
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  {session?.email} · Role:{" "}
                  <span className="capitalize">{displayRole}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccountOpen(false)}
                aria-label="Close account settings"
                className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-2.5">
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Display Name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="flex-1 rounded-xl border border-white/[0.12] bg-[#080A16] px-3 py-2 text-sm text-white outline-none focus:border-[#8B5CF6]"
                />
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#3B82F6] px-3.5 py-2 text-xs font-medium text-white hover:brightness-110 disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </form>

            <form
              onSubmit={handleChangePassword}
              className="space-y-3 border-t border-white/[0.08] pt-4"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
                <KeyRound className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span>Change Password</span>
              </div>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3 py-2 text-sm text-white outline-none placeholder:text-[#64748B] focus:border-[#8B5CF6]"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 characters)"
                className="w-full rounded-xl border border-white/[0.12] bg-[#080A16] px-3 py-2 text-sm text-white outline-none placeholder:text-[#64748B] focus:border-[#8B5CF6]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/[0.12] disabled:opacity-50"
                >
                  {savingAccount && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  <span>Update password</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
