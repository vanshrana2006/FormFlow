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
        className={`flex h-full shrink-0 flex-col border-r border-white/[0.09] bg-[#08080A] transition-[width] duration-200 ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        {/* Brand Header */}
        <div
          className={`flex h-15 items-center border-b border-white/[0.09] ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <Link
            href="/dashboard"
            onClick={onNavigate}
            title="FormFlow Studio"
            className="group flex items-center gap-2.5"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[3px] border border-white/20 bg-[#F4F3EE] text-[#08080A] transition group-hover:border-[#D4FF00] group-hover:bg-[#D4FF00]">
              <Layers className="h-3.5 w-3.5" />
            </div>
            {!collapsed && (
              <div>
                <span className="font-display block text-[15px] font-semibold leading-none tracking-[-0.02em] text-[#F4F3EE]">
                  FormFlow
                </span>
                <span className="font-mono-tech mt-1 block text-[9px] font-medium uppercase tracking-[0.16em] text-[#7A7B86]">
                  STUDIO // V2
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
              className="rounded-[3px] p-1.5 text-[#7A7B86] transition hover:bg-white/[0.06] hover:text-[#F4F3EE]"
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
              className={`flex w-full items-center justify-center gap-2 rounded-[4px] border border-transparent bg-[#F4F3EE] py-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#08080A] transition hover:bg-[#D4FF00] active:scale-[0.985] ${
                collapsed ? "px-0" : "px-3.5"
              }`}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span>Create new form</span>}
            </button>
          ) : (
            <Link
              href="/dashboard"
              onClick={onNavigate}
              title="New form"
              className={`flex w-full items-center justify-center gap-2 rounded-[4px] border border-transparent bg-[#F4F3EE] py-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#08080A] transition hover:bg-[#D4FF00] ${
                collapsed ? "px-0" : "px-3.5"
              }`}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              {!collapsed && <span>New form</span>}
            </Link>
          )}

          {collapsed && onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="mt-2 flex w-full items-center justify-center rounded-[3px] py-1.5 text-[#7A7B86] transition hover:bg-white/[0.06] hover:text-[#F4F3EE]"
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
                <div className="font-mono-tech px-2.5 pb-1.5 pt-1 text-[9.5px] font-medium uppercase tracking-[0.18em] text-[#64656F]">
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
                      className={`group relative flex w-full items-center rounded-[4px] py-2 text-[13px] font-medium transition ${
                        collapsed
                          ? "justify-center px-2"
                          : "justify-between px-2.5"
                      } ${
                        active
                          ? "bg-[#15151B] text-[#F4F3EE] shadow-[inset_2px_0_0_#D4FF00,inset_0_0_0_1px_rgba(244,243,238,0.1)]"
                          : "text-[#8E9099] hover:bg-white/[0.04] hover:text-[#F4F3EE]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 transition ${
                            active
                              ? "text-[#D4FF00]"
                              : "text-[#64656F] group-hover:text-[#F4F3EE]"
                          }`}
                        />
                        {!collapsed && <span>{item.label}</span>}
                      </span>
                      {!collapsed &&
                        item.href === "/dashboard" &&
                        typeof formCount === "number" && (
                          <span className="font-mono-tech tabular-nums rounded-[2px] border border-white/10 bg-[#08080A] px-1.5 py-0.5 text-[10px] font-medium text-[#A4A6B0]">
                            {String(formCount).padStart(2, "0")}
                          </span>
                        )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Direct shortcut back to Landing Atlas */}
          <div className="mt-2 border-t border-white/[0.07] pt-3">
            <Link
              href="/"
              onClick={onNavigate}
              title="3D Atlas"
              className={`group flex items-center rounded-[4px] py-2 text-xs font-medium text-[#8E9099] transition hover:bg-white/[0.04] hover:text-[#D4FF00] ${
                collapsed ? "justify-center px-2" : "gap-2.5 px-2.5"
              }`}
            >
              <Compass className="h-4 w-4 shrink-0 text-[#2B59FF] group-hover:text-[#D4FF00]" />
              {!collapsed && <span>Public Landing</span>}
            </Link>
          </div>
        </nav>

        {/* Authenticated User Profile Footer */}
        <div className="border-t border-white/[0.09] p-2.5">
          {collapsed ? (
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={openAccountModal}
                title={`${displayUser} · Account settings`}
                aria-label="Account settings"
                className="font-mono-tech flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/15 bg-[#15151B] text-[11px] font-semibold text-[#F4F3EE] transition hover:border-[#D4FF00] hover:text-[#D4FF00]"
              >
                {displayUser.slice(0, 2).toUpperCase()}
              </button>
              {session && (
                <button
                  type="button"
                  onClick={() => void logout()}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-[3px] p-1.5 text-[#8E9099] transition hover:bg-[#FF3D00]/15 hover:text-[#FF3D00]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-[4px] border border-white/[0.09] bg-[#0F0F13] px-2.5 py-2">
              <button
                type="button"
                onClick={openAccountModal}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                title="Account settings"
              >
                <div className="font-mono-tech flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-white/15 bg-[#15151B] text-[11px] font-semibold text-[#D4FF00]">
                  {displayUser.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#F4F3EE]">
                    {displayUser}
                  </p>
                  <p className="font-mono-tech truncate text-[10px] text-[#7A7B86]">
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
                  className="rounded-[3px] p-1.5 text-[#8E9099] transition hover:bg-white/[0.08] hover:text-[#F4F3EE]"
                >
                  <Settings className="h-3.5 w-3.5" />
                </button>
                {session && (
                  <button
                    type="button"
                    onClick={() => void logout()}
                    title="Sign out"
                    aria-label="Sign out"
                    className="rounded-[3px] p-1.5 text-[#8E9099] transition hover:bg-[#FF3D00]/15 hover:text-[#FF3D00]"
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
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="relative z-10 w-full max-w-md space-y-5 rounded-[6px] border border-white/[0.16] bg-[#0F0F13] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold tracking-tight text-[#F4F3EE]">
                  Account Settings
                </h2>
                <p className="font-mono-tech text-[11px] text-[#7A7B86]">
                  {session?.email} · Role:{" "}
                  <span className="capitalize text-[#A4A6B0]">{displayRole}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccountOpen(false)}
                aria-label="Close account settings"
                className="rounded-[3px] p-1.5 text-[#8E9099] hover:bg-white/[0.08] hover:text-[#F4F3EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-2.5">
              <label className="font-mono-tech block text-[10px] font-medium uppercase tracking-[0.14em] text-[#8E9099]">
                Display Name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="flex-1 rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                />
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00] disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </form>

            <form
              onSubmit={handleChangePassword}
              className="space-y-3 border-t border-white/[0.08] pt-4"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F3EE]">
                <KeyRound className="h-3.5 w-3.5 text-[#2B59FF]" />
                <span>Change Password</span>
              </div>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none placeholder:text-[#64656F] focus:border-[#D4FF00]"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 characters)"
                className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none placeholder:text-[#64656F] focus:border-[#D4FF00]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingAccount}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-white/[0.14] bg-[#15151B] px-3.5 py-2 text-xs font-medium text-[#F4F3EE] transition hover:border-white/30 hover:bg-white/[0.08] disabled:opacity-50"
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
