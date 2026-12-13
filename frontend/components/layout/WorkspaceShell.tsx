"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Menu, Users, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { WorkspaceSidebar } from "@/components/layout/WorkspaceSidebar";

interface WorkspaceShellProps {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  headerActions?: React.ReactNode;
  onCreateForm?: () => void;
  formCount?: number;
  workspaceName?: string;
  children: React.ReactNode;
}

const SIDEBAR_COLLAPSE_KEY = "ff_sidebar_collapsed";

export function WorkspaceShell({
  title,
  subtitle,
  badge,
  headerActions,
  onCreateForm,
  formCount,
  workspaceName,
  children,
}: WorkspaceShellProps) {
  const { session } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY);
      if (saved === "1") setCollapsed(true);
    } catch {
      // ignore storage unavailability
    }
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const activeWorkspace =
    workspaceName || session?.workspace_name || "Workspace";

  return (
    <div className="flex h-screen overflow-hidden bg-[#F5F6FA] text-[#171923]">
      {/* Desktop Collapsible Sidebar */}
      <div className="hidden md:block">
        <WorkspaceSidebar
          onCreateForm={onCreateForm}
          formCount={formCount}
          workspaceName={activeWorkspace}
          collapsed={collapsed}
          onToggleCollapse={handleToggleCollapse}
        />
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-[#171923]/35 backdrop-blur-[2px]"
          />
          <div className="relative z-10 flex h-full w-64 shadow-2xl">
            <WorkspaceSidebar
              onCreateForm={() => {
                setMobileMenuOpen(false);
                onCreateForm?.();
              }}
              formCount={formCount}
              workspaceName={activeWorkspace}
              onNavigate={() => setMobileMenuOpen(false)}
            />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-3.5 rounded-lg p-1.5 text-[#747B8C] hover:bg-[#F1F3F9]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Column */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="glass-header flex h-15 shrink-0 items-center justify-between gap-3 border-b border-[#E2E6F0] px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2E6F0] bg-white text-[#171923] hover:bg-[#F8F9FC] md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="truncate text-[15px] font-semibold tracking-tight text-[#171923]">
                  {title}
                </h1>
                {badge}
              </div>
              {subtitle && (
                <p className="hidden truncate text-xs text-[#747B8C] sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Active Workspace Pill linking to Team & Workspace Settings */}
            <Link
              href="/team"
              title="Workspace & Team settings"
              className="hidden items-center gap-1.5 rounded-xl border border-[#E2E6F0] bg-[#F8F9FC] px-2.5 py-1.5 text-xs font-medium text-[#5B6275] transition hover:border-[#CBD2E1] hover:text-[#171923] lg:inline-flex"
            >
              <Building2 className="h-3.5 w-3.5 text-[#4F46E5]" />
              <span className="max-w-[130px] truncate">{activeWorkspace}</span>
              <Users className="h-3 w-3 text-[#747B8C]" />
            </Link>

            {headerActions}
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}
