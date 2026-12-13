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
        className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[#8E9099] transition hover:bg-white/[0.08] hover:text-[#F4F3EE]"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className="absolute right-0 top-9 z-30 w-48 rounded-[4px] border border-white/[0.16] bg-[#0F0F13] py-1.5 shadow-[0_18px_42px_rgba(0,0,0,0.92)]"
        >
          <Link
            href={`/forms/${form.id}/edit`}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#E2E8F0] transition hover:bg-white/[0.07] hover:text-[#F4F3EE]"
          >
            <Pencil className="h-3.5 w-3.5 text-[#D4FF00]" />
            <span>Edit form</span>
          </Link>
          <Link
            href={`/forms/${form.id}/results`}
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#E2E8F0] transition hover:bg-white/[0.07] hover:text-[#F4F3EE]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#2B59FF]" />
            <span>Results ({form.response_count})</span>
          </Link>
          {onTogglePublish && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onTogglePublish(form);
              }}
              className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#E2E8F0] transition hover:bg-white/[0.07] hover:text-[#F4F3EE]"
            >
              {isPublished ? (
                <>
                  <Lock className="h-3.5 w-3.5 text-[#8E9099]" />
                  <span>Unpublish</span>
                </>
              ) : (
                <>
                  <Globe className="h-3.5 w-3.5 text-[#00C47D]" />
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
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#E2E8F0] transition hover:bg-white/[0.07] hover:text-[#F4F3EE]"
              >
                <Link2 className="h-3.5 w-3.5 text-[#8E9099]" />
                <span>Copy share link</span>
              </button>
              <Link
                href={`/form/${form.share_id}`}
                target="_blank"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#E2E8F0] transition hover:bg-white/[0.07] hover:text-[#F4F3EE]"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#8E9099]" />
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
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#E2E8F0] transition hover:bg-white/[0.07] hover:text-[#F4F3EE]"
          >
            <Pencil className="h-3.5 w-3.5 text-[#8E9099]" />
            <span>Rename</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onDuplicate(form);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#E2E8F0] transition hover:bg-white/[0.07] hover:text-[#F4F3EE]"
          >
            <Copy className="h-3.5 w-3.5 text-[#8E9099]" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onDelete(form);
            }}
            className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm text-[#FF6B47] transition hover:bg-[#FF3D00]/15"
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
      : "#2B59FF";

  if (viewMode === "list") {
    return (
      <div
        className={`group relative flex items-center justify-between gap-4 border-b border-white/[0.07] bg-transparent px-5 py-3.5 transition first:rounded-t-[6px] last:rounded-b-[6px] last:border-b-0 hover:bg-white/[0.03] ${
          menuOpen ? "z-40" : ""
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <div
            className="h-7 w-[3px] shrink-0 rounded-[1px]"
            style={{ backgroundColor: accentBar }}
          />
          <div className="min-w-0 flex-1">
            <Link
              href={`/forms/${form.id}/edit`}
              className="font-display block truncate text-sm font-medium text-[#F4F3EE] hover:text-[#D4FF00]"
            >
              {form.title}
            </Link>
            <p className="font-mono-tech truncate text-[11px] text-[#7A7B86]">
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
            className="font-mono-tech tabular-nums min-w-[96px] text-right text-xs font-medium text-[#CBD5E1] transition hover:text-[#D4FF00]"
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
      className={`group relative flex flex-col justify-between overflow-visible rounded-[6px] border border-white/[0.1] bg-[#0F0F13] transition duration-200 ${
        menuOpen
          ? "z-40 border-[#D4FF00]/55"
          : "hover:-translate-y-0.5 hover:border-white/30"
      }`}
    >
      <div
        className="h-[3px] w-full rounded-t-[6px]"
        style={{ backgroundColor: accentBar }}
      />
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone={isPublished ? "published" : "draft"} dot>
                {isPublished ? "Published" : "Draft"}
              </Badge>
              <span className="font-mono-tech tabular-nums text-[10px] font-medium text-[#7A7B86]">
                {String(form.question_count).padStart(2, "0")}{" "}
                {form.question_count === 1 ? "Q" : "Qs"}
              </span>
            </div>
            {actionMenu}
          </div>

          <Link href={`/forms/${form.id}/edit`} className="mt-3.5 block">
            <h3 className="font-display line-clamp-2 text-[16px] font-semibold leading-snug tracking-[-0.015em] text-[#F4F3EE] transition group-hover:text-[#D4FF00]">
              {form.title}
            </h3>
            {form.description ? (
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#8E9099]">
                {form.description}
              </p>
            ) : (
              <p className="font-mono-tech mt-2 text-[11px] text-[#64656F]">
                OPEN STUDIO CANVAS &rarr;
              </p>
            )}
          </Link>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-3.5 text-xs text-[#8E9099]">
          <Link
            href={`/forms/${form.id}/results`}
            className="font-mono-tech tabular-nums inline-flex items-center gap-1.5 text-[11px] font-medium text-[#CBD5E1] transition hover:text-[#D4FF00]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#2B59FF]" />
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
                className="rounded-[3px] p-1 text-[#8E9099] transition hover:bg-white/[0.08] hover:text-[#F4F3EE]"
              >
                <Link2 className="h-3.5 w-3.5" />
              </button>
            )}
            <span className="font-mono-tech text-[10px] text-[#7A7B86]">
              Updated {formatRelativeTime(form.updated_at)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
