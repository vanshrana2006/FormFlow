"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Lock,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui";
import { formatRelativeTime } from "@/lib/formatters";
import type { FormSummary } from "@/types/form";

interface FormCardProps {
  form: FormSummary;
  viewMode: "grid" | "list";
  onRename: (form: FormSummary) => void;
  onDuplicate: (form: FormSummary) => void;
  onDelete: (form: FormSummary) => void;
  onTogglePublish?: (form: FormSummary) => void;
  onCopyLink: (form: FormSummary) => void;
}

export function FormCard({
  form,
  viewMode,
  onRename,
  onDuplicate,
  onDelete,
  onTogglePublish,
  onCopyLink,
}: FormCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [menuOpen]);

  const isPublished = form.status === "published" && Boolean(form.share_id);

  const actionMenu = (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-label={`Actions for ${form.title}`}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] transition hover:bg-white/[0.08] hover:text-white"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-9 z-30 w-48 rounded-xl border border-white/[0.14] bg-[#0D1020]/95 py-1.5 shadow-[0_18px_42px_rgba(0,0,0,0.85)] backdrop-blur-xl"
        >
          <Link
            href={`/forms/${form.id}/edit`}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#E2E8F0] transition hover:bg-white/[0.08] hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5 text-[#A78BFA]" />
            <span>Edit form</span>
          </Link>
          <Link
            href={`/forms/${form.id}/results`}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#E2E8F0] transition hover:bg-white/[0.08] hover:text-white"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>Results ({form.response_count})</span>
          </Link>
          {onTogglePublish && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onTogglePublish(form);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#E2E8F0] transition hover:bg-white/[0.08] hover:text-white"
            >
              {isPublished ? (
                <>
                  <Lock className="h-3.5 w-3.5 text-[#94A3B8]" />
                  <span>Unpublish</span>
                </>
              ) : (
                <>
                  <Globe className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Publish</span>
                </>
              )}
            </button>
          )}
          {isPublished && (
            <>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onCopyLink(form);
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#E2E8F0] transition hover:bg-white/[0.08] hover:text-white"
              >
                <Link2 className="h-3.5 w-3.5 text-[#94A3B8]" />
                <span>Copy share link</span>
              </button>
              <Link
                href={`/form/${form.share_id}`}
                target="_blank"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#E2E8F0] transition hover:bg-white/[0.08] hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#94A3B8]" />
                <span>Open live form</span>
              </Link>
            </>
          )}
          <div className="my-1 border-t border-white/[0.08]" />
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onRename(form);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#E2E8F0] transition hover:bg-white/[0.08] hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5 text-[#94A3B8]" />
            <span>Rename</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onDuplicate(form);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#E2E8F0] transition hover:bg-white/[0.08] hover:text-white"
          >
            <Copy className="h-3.5 w-3.5 text-[#94A3B8]" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onDelete(form);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-rose-400 transition hover:bg-rose-500/15"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );

  const accentBar =
    form.theme?.accent_color &&
    form.theme.accent_color !== "#FFFFFF" &&
    form.theme.accent_color !== "#141413"
      ? form.theme.accent_color
      : "#8B5CF6";

  if (viewMode === "list") {
    return (
      <div
        className={`group relative flex items-center justify-between gap-4 border-b border-white/[0.07] bg-transparent px-5 py-3.5 transition first:rounded-t-2xl last:rounded-b-2xl last:border-b-0 hover:bg-white/[0.04] ${
          menuOpen ? "z-40" : ""
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <div
            className="h-8 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: accentBar }}
          />
          <div className="min-w-0 flex-1">
            <Link
              href={`/forms/${form.id}/edit`}
              className="block truncate text-sm font-medium text-[#F8FAFC] hover:text-[#38BDF8] hover:underline"
            >
              {form.title}
            </Link>
            <p className="truncate text-xs text-[#94A3B8]">
              <span className="tabular-nums">{form.question_count}</span>{" "}
              {form.question_count === 1 ? "question" : "questions"} · Updated{" "}
              {formatRelativeTime(form.updated_at)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Badge tone={isPublished ? "published" : "draft"} dot>
            {isPublished ? "Published" : "Draft"}
          </Badge>

          <Link
            href={`/forms/${form.id}/results`}
            className="tabular-nums min-w-[92px] text-right text-xs font-medium text-[#CBD5E1] transition hover:text-[#38BDF8]"
          >
            {form.response_count}{" "}
            {form.response_count === 1 ? "response" : "responses"}
          </Link>

          {actionMenu}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`group relative flex flex-col justify-between overflow-visible rounded-2xl border border-white/[0.1] bg-[#0D1020]/80 backdrop-blur-xl shadow-[0_14px_38px_-14px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.06)] transition duration-200 ${
        menuOpen
          ? "z-40 border-[#8B5CF6]/55 shadow-[0_22px_48px_-16px_rgba(124,58,237,0.35)]"
          : "hover:-translate-y-0.5 hover:border-[#8B5CF6]/45 hover:shadow-[0_22px_48px_-16px_rgba(124,58,237,0.28)]"
      }`}
    >
      <div
        className="h-1 w-full rounded-t-2xl"
        style={{ backgroundColor: accentBar }}
      />
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone={isPublished ? "published" : "draft"} dot>
                {isPublished ? "Published" : "Draft"}
              </Badge>
              <span className="tabular-nums text-[11px] font-medium text-[#94A3B8]">
                {form.question_count} {form.question_count === 1 ? "Q" : "Qs"}
              </span>
            </div>
            {actionMenu}
          </div>

          <Link href={`/forms/${form.id}/edit`} className="mt-3.5 block">
            <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#F8FAFC] transition group-hover:text-[#38BDF8]">
              {form.title}
            </h3>
            {form.description ? (
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
                {form.description}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-[#64748B]">
                Click to open builder studio
              </p>
            )}
          </Link>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-3.5 text-xs text-[#94A3B8]">
          <Link
            href={`/forms/${form.id}/results`}
            className="tabular-nums inline-flex items-center gap-1.5 font-medium text-[#CBD5E1] transition hover:text-[#38BDF8]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#8B5CF6]" />
            <span>
              {form.response_count}{" "}
              {form.response_count === 1 ? "response" : "responses"}
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {isPublished && (
              <button
                type="button"
                onClick={() => onCopyLink(form)}
                title="Copy public form link"
                aria-label={`Copy share link for ${form.title}`}
                className="rounded-md p-1 text-[#94A3B8] transition hover:bg-white/[0.08] hover:text-white"
              >
                <Link2 className="h-3.5 w-3.5" />
              </button>
            )}
            <span className="text-[11px]">
              Updated {formatRelativeTime(form.updated_at)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
