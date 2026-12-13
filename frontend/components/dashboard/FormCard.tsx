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
import { formatRelativeTime } from "@/lib/formatters";
import { Badge } from "@/components/ui";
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
        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#737373] transition hover:bg-[#F3F3F2] hover:text-[#191919]"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-9 z-30 w-48 rounded-xl border border-[#E5E5E3] bg-white py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.1)]"
        >
          <Link
            href={`/forms/${form.id}/edit`}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#191919] transition hover:bg-[#F7F7F6]"
          >
            <Pencil className="h-3.5 w-3.5 text-[#5E5E5E]" />
            <span>Edit form</span>
          </Link>
          <Link
            href={`/forms/${form.id}/results`}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#191919] transition hover:bg-[#F7F7F6]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#5E5E5E]" />
            <span>Results ({form.response_count})</span>
          </Link>
          {onTogglePublish && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onTogglePublish(form);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#191919] transition hover:bg-[#F7F7F6]"
            >
              {isPublished ? (
                <>
                  <Lock className="h-3.5 w-3.5 text-[#5E5E5E]" />
                  <span>Unpublish</span>
                </>
              ) : (
                <>
                  <Globe className="h-3.5 w-3.5 text-emerald-600" />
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
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#191919] transition hover:bg-[#F7F7F6]"
              >
                <Link2 className="h-3.5 w-3.5 text-[#5E5E5E]" />
                <span>Copy share link</span>
              </button>
              <Link
                href={`/form/${form.share_id}`}
                target="_blank"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#191919] transition hover:bg-[#F7F7F6]"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#5E5E5E]" />
                <span>Open live form</span>
              </Link>
            </>
          )}
          <div className="my-1 border-t border-[#E5E5E3]" />
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onRename(form);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#191919] transition hover:bg-[#F7F7F6]"
          >
            <Pencil className="h-3.5 w-3.5 text-[#5E5E5E]" />
            <span>Rename</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onDuplicate(form);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#191919] transition hover:bg-[#F7F7F6]"
          >
            <Copy className="h-3.5 w-3.5 text-[#5E5E5E]" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onDelete(form);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-rose-600 transition hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );

  if (viewMode === "list") {
    return (
      <div
        className={`group relative flex items-center justify-between gap-4 border-b border-[#E6E4DE] bg-white px-5 py-3.5 transition first:rounded-t-2xl last:rounded-b-2xl last:border-b-0 hover:bg-[#FAF9F7] ${
          menuOpen ? "z-40" : ""
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <div
            className="h-8 w-1.5 shrink-0 rounded-full"
            style={{
              backgroundColor:
                form.theme?.accent_color && form.theme.accent_color !== "#FFFFFF"
                  ? form.theme.accent_color
                  : "#141413",
            }}
          />
          <div className="min-w-0 flex-1">
            <Link
              href={`/forms/${form.id}/edit`}
              className="block truncate text-sm font-medium text-[#141413] hover:text-[#0445AF] hover:underline"
            >
              {form.title}
            </Link>
            <p className="truncate text-xs text-[#86867F]">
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
            className="tabular-nums min-w-[92px] text-right text-xs font-medium text-[#585852] transition hover:text-[#141413]"
          >
            {form.response_count}{" "}
            {form.response_count === 1 ? "response" : "responses"}
          </Link>

          {actionMenu}
        </div>
      </div>
    );
  }

  const accentBar =
    form.theme?.accent_color && form.theme.accent_color !== "#FFFFFF"
      ? form.theme.accent_color
      : "#141413";

  return (
    <div
      className={`group relative flex flex-col justify-between overflow-visible rounded-2xl border border-[#E6E4DE] bg-white shadow-[0_1px_2px_rgba(20,20,19,0.03)] transition duration-200 ${
        menuOpen
          ? "z-40 border-[#D0CEC6] shadow-[0_12px_28px_-10px_rgba(20,20,19,0.1)]"
          : "hover:-translate-y-0.5 hover:border-[#D0CEC6] hover:shadow-[0_12px_28px_-10px_rgba(20,20,19,0.1)]"
      }`}
    >
      {/* Accent color hairline */}
      <div
        className="h-1 w-full rounded-t-2xl"
        style={{ backgroundColor: accentBar }}
      />
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isPublished
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60"
                    : "bg-[#F1F0EC] text-[#585852]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isPublished ? "bg-emerald-600" : "bg-[#86867F]"
                  }`}
                />
                {isPublished ? "Published" : "Draft"}
              </span>
              <span className="tabular-nums text-[11px] font-medium text-[#86867F]">
                {form.question_count} {form.question_count === 1 ? "Q" : "Qs"}
              </span>
            </div>
            {actionMenu}
          </div>

          <Link href={`/forms/${form.id}/edit`} className="mt-3.5 block">
            <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#141413] transition group-hover:text-[#0445AF]">
              {form.title}
            </h3>
            {form.description ? (
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#73736D]">
                {form.description}
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-[#A3A39C]">
                Click to open builder studio
              </p>
            )}
          </Link>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#F1F0EC] pt-3.5 text-xs text-[#86867F]">
          <Link
            href={`/forms/${form.id}/results`}
            className="tabular-nums inline-flex items-center gap-1.5 font-medium text-[#585852] transition hover:text-[#141413]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#86867F]" />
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
                className="rounded-md p-1 text-[#86867F] transition hover:bg-[#F1F0EC] hover:text-[#141413]"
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
