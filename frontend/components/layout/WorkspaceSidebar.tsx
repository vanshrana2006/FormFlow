"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart2,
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
  { href: "/", label: "Forms", icon: FolderKanban, group: "WORKSPACE" },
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
        className={`flex h-full shrink-0 flex-col border-r border-[#E2E6F0] bg-white/95 backdrop-blur-sm transition-[width] duration-200 ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        {/* Brand Header */}
        <div
          className={`flex h-15 items-center border-b border-[#E2E6F0] ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <Link
            href="/"
            onClick={onNavigate}
            title="FormFlow"
            className="group flex items-center gap-2.5"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4F46E5] to-[#3730A3] text-white shadow-[0_2px_8px_rgba(79,70,229,0.28)] transition group-hover:scale-[1.03]">
              <Layers className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div>
                <span className="block text-[15px] font-semibold leading-none tracking-tight text-[#171923]">
                  FormFlow
                </span>
                <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-wider text-[#747B8C]">
                  Studio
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
              className="rounded-lg p-1.5 text-[#747B8C] transition hover:bg-[#F1F3F9] hover:text-[#171923]"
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
              className={`flex w-full items-center justify-center gap-2 rounded-xl bg-[#141413] py-2.5 text-[13px] font-medium text-white shadow-2xs transition hover:bg-[#2A2A27] active:scale-[0.985] ${
                collapsed ? "px-0" : "px-3.5"
              }`}
            >
              <Plus className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Create new form</span>}
            </button>
          ) : (
            <Link
              href="/"
              onClick={onNavigate}
              title="New form"
              className={`flex w-full items-center justify-center gap-2 rounded-xl bg-[#141413] py-2.5 text-[13px] font-medium text-white shadow-2xs transition hover:bg-[#2A2A27] ${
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
              className="mt-2 flex w-full items-center justify-center rounded-lg py-1.5 text-[#86867F] transition hover:bg-[#F6F6F4] hover:text-[#141413]"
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
                <div className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#86867F]">
                  {group}
                </div>
              )}
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/"
                      ? pathname === "/" || pathname.startsWith("/forms/")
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
                          ? "bg-[#EEF2FF] text-[#171923] shadow-[inset_0_0_0_1px_rgba(79,70,229,0.16)]"
                          : "text-[#5B6275] hover:bg-[#F8F9FC] hover:text-[#171923]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 transition ${
                            active
                              ? "text-[#4F46E5]"
                              : "text-[#747B8C] group-hover:text-[#171923]"
                          }`}
                        />
                        {!collapsed && <span>{item.label}</span>}
                      </span>
                      {!collapsed &&
                        item.href === "/" &&
                        typeof formCount === "number" && (
                          <span className="tabular-nums rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#5B6275] ring-1 ring-[#E2E6F0]">
                            {formCount}
                          </span>
                        )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Authenticated User Profile Footer */}
        <div className="border-t border-[#E6E4DE] p-2.5">
          {collapsed ? (
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={openAccountModal}
                title={`${displayUser} · Account settings`}
                aria-label="Account settings"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#141413] text-xs font-semibold text-white transition hover:opacity-90"
              >
                {displayUser.slice(0, 2).toUpperCase()}
              </button>
              {session && (
                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-lg p-1.5 text-[#86867F] transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E4DE] bg-[#F9F9F7] px-2.5 py-2">
              <button
                type="button"
                onClick={openAccountModal}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                title="Account settings"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#141413] text-xs font-semibold text-white">
                  {displayUser.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#141413]">
                    {displayUser}
                  </p>
                  <p className="truncate text-[11px] text-[#86867F]">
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
                  className="rounded-lg p-1.5 text-[#86867F] transition hover:bg-[#EAE8E1] hover:text-[#141413]"
                >
                  <Settings className="h-3.5 w-3.5" />
                </button>
                {session && (
                  <button
                    type="button"
                    onClick={() => void logout()}
                    title="Sign out"
                    aria-label="Sign out"
                    className="rounded-lg p-1.5 text-[#86867F] transition hover:bg-rose-50 hover:text-rose-600"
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
            className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-md space-y-5 rounded-2xl border border-[#E6E4DE] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#141413]">
                  Account Settings
                </h2>
                <p className="text-xs text-[#86867F]">
                  {session?.email} · Role:{" "}
                  <span className="capitalize">{displayRole}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccountOpen(false)}
                aria-label="Close account settings"
                className="rounded-lg p-1.5 text-[#86867F] hover:bg-[#F6F6F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-2.5">
              <label className="block text-xs font-medium text-[#585852]">
                Display Name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="flex-1 rounded-xl border border-[#E6E4DE] px-3 py-2 text-sm outline-none focus:border-[#141413]"
                />
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="rounded-xl bg-[#141413] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2A2A27] disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </form>

            <form
              onSubmit={handleChangePassword}
              className="space-y-3 border-t border-[#E6E4DE] pt-4"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#141413]">
                <KeyRound className="h-3.5 w-3.5 text-[#0445AF]" />
                <span>Change Password</span>
              </div>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-xl border border-[#E6E4DE] px-3 py-2 text-sm outline-none focus:border-[#141413]"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 characters)"
                className="w-full rounded-xl border border-[#E6E4DE] px-3 py-2 text-sm outline-none focus:border-[#141413]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E4DE] bg-[#F6F6F4] px-3.5 py-2 text-xs font-medium text-[#141413] hover:bg-[#EAE8E1] disabled:opacity-50"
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
