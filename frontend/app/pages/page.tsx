"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Globe,
  LayoutTemplate,
  Loader2,
  Monitor,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useToast } from "@/components/common/ToastProvider";
import { WorkspaceShell } from "@/components/layout/WorkspaceShell";
import { extractErrorMessage } from "@/lib/api";
import { formsService } from "@/services/formsService";
import { platformService } from "@/services/platformService";
import type { FormSummary, LandingPage, LandingPageBlock } from "@/types/form";

export default function LandingPagesBuilderPage() {
  const { showToast } = useToast();

  const [pages, setPages] = useState<LandingPage[]>([]);
  const [forms, setForms] = useState<FormSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewMobile, setPreviewMobile] = useState(false);
  const blockSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (blockSaveTimerRef.current) clearTimeout(blockSaveTimerRef.current);
    };
  }, []);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [pData, fData] = await Promise.all([
        platformService.listPages(),
        formsService.listForms({ status: "published" }),
      ]);
      setPages(pData);
      setForms(fData);
      setSelectedId((prev) => prev ?? pData[0]?.id ?? null);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load landing pages"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedPage = pages.find((p) => p.id === selectedId) || null;

  const handleCreatePage = async () => {
    try {
      const created = await platformService.createPage({
        title: `Landing Page ${pages.length + 1}`,
        description: "Capture leads with a conversational embedded form.",
      });
      setPages((prev) => [created, ...prev]);
      setSelectedId(created.id);
      showToast("Landing page created", "success");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not create page"), "error");
    }
  };

  const handleUpdatePage = async (
    pageId: string,
    patch: Parameters<typeof platformService.updatePage>[1]
  ) => {
    try {
      const updated = await platformService.updatePage(pageId, patch);
      setPages((prev) => prev.map((p) => (p.id === pageId ? updated : p)));
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not save page"), "error");
    }
  };

  const handleDeletePage = async (pageId: string) => {
    try {
      await platformService.deletePage(pageId);
      const remaining = pages.filter((p) => p.id !== pageId);
      setPages(remaining);
      if (selectedId === pageId) setSelectedId(remaining[0]?.id ?? null);
      showToast("Landing page deleted", "info");
    } catch (err) {
      showToast(extractErrorMessage(err, "Could not delete page"), "error");
    }
  };

  const handleAddBlock = (type: LandingPageBlock["type"]) => {
    if (!selectedPage) return;
    const id = `blk-${Date.now().toString(36)}`;
    const defaults: Record<LandingPageBlock["type"], Record<string, unknown>> = {
      hero: {
        headline: "Tell your story here",
        subheadline: "A short, compelling subheadline.",
        cta_label: "Get started",
      },
      text: {
        heading: "About this section",
        body: "Share key benefits, instructions, or context for visitors.",
      },
      image: {
        url: "",
        caption: "Optional image caption",
      },
      form_embed: {
        share_id: forms[0]?.share_id || "",
        title: forms[0]?.title || "Embedded Form",
      },
      cta: {
        label: "Learn more",
        url: "https://example.com",
      },
    };
    const nextBlocks = [
      ...selectedPage.blocks,
      { id, type, data: defaults[type] },
    ];
    void handleUpdatePage(selectedPage.id, { blocks: nextBlocks });
  };

  const handleUpdateBlockData = (
    blockId: string,
    patch: Record<string, unknown>
  ) => {
    if (!selectedPage) return;
    const nextBlocks = selectedPage.blocks.map((b) =>
      b.id === blockId ? { ...b, data: { ...b.data, ...patch } } : b
    );
    setPages((prev) =>
      prev.map((p) =>
        p.id === selectedPage.id ? { ...p, blocks: nextBlocks } : p
      )
    );
    if (blockSaveTimerRef.current) clearTimeout(blockSaveTimerRef.current);
    const targetPageId = selectedPage.id;
    blockSaveTimerRef.current = setTimeout(() => {
      void handleUpdatePage(targetPageId, { blocks: nextBlocks });
    }, 400);
  };

  const handleRemoveBlock = (blockId: string) => {
    if (!selectedPage) return;
    const nextBlocks = selectedPage.blocks.filter((b) => b.id !== blockId);
    void handleUpdatePage(selectedPage.id, { blocks: nextBlocks });
  };

  return (
    <WorkspaceShell
      title="Landing Pages"
      subtitle="Publish micro-sites with embedded interactive forms"
      badge={
        <span className="font-mono-tech tabular-nums rounded-[3px] border border-white/10 bg-[#0F0F13] px-2 py-0.5 text-[11px] font-medium text-[#CBD5E1]">
          {pages.length}
        </span>
      }
      headerActions={
        <button
          type="button"
          onClick={() => void handleCreatePage()}
          className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#F4F3EE] px-3.5 py-1.5 text-xs font-semibold text-[#08080A] transition hover:bg-[#D4FF00]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create page</span>
        </button>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
          {/* Mobile & Tablet Page Switcher (< lg) */}
          <div className="flex items-center gap-2 border-b border-white/[0.09] bg-[#08080A] px-3 py-2 lg:hidden">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#D4FF00]" />
            ) : pages.length === 0 ? (
              <span className="text-xs text-[#8E9099]">No pages yet.</span>
            ) : (
              <>
                <select
                  aria-label="Select landing page"
                  value={selectedId || ""}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="min-w-0 flex-1 rounded-[4px] border border-white/[0.12] bg-[#0F0F13] px-2.5 py-1.5 text-xs font-medium text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                >
                  {pages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
                {selectedPage && (
                  <button
                    type="button"
                    onClick={() => void handleDeletePage(selectedPage.id)}
                    aria-label={`Delete ${selectedPage.title}`}
                    className="rounded-[4px] border border-white/[0.12] bg-[#0F0F13] p-1.5 text-[#8E9099] hover:border-[#FF3D00]/40 hover:text-[#FF6B47]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            )}
          </div>

          {/* Desktop Pages List */}
          <aside className="hidden w-60 shrink-0 flex-col overflow-y-auto border-r border-white/[0.09] bg-[#08080A] p-3 lg:flex">
            <p className="font-mono-tech px-2 pb-2 text-[10px] font-medium uppercase tracking-[0.16em] text-[#7A7B86]">
              Your Pages
            </p>
            {loading ? (
              <Loader2 className="m-4 h-4 w-4 animate-spin text-[#D4FF00]" />
            ) : pages.length === 0 ? (
              <p className="px-2 text-xs text-[#8E9099]">No pages yet.</p>
            ) : (
              <div className="space-y-1">
                {pages.map((p) => (
                  <div
                    key={p.id}
                    className={`group flex items-center justify-between rounded-[4px] px-2.5 py-2 text-xs transition ${
                      selectedId === p.id
                        ? "bg-[#15151B] font-semibold text-[#F4F3EE] ring-1 ring-[#D4FF00]/50"
                        : "text-[#8E9099] hover:bg-white/[0.04] hover:text-[#F4F3EE]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      className="min-w-0 flex-1 truncate text-left"
                    >
                      {p.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeletePage(p.id)}
                      aria-label={`Delete ${p.title}`}
                      className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 rounded p-0.5 text-[#8E9099] hover:text-[#FF6B47]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </aside>

          {/* Page Editor + Responsive Preview */}
          {!selectedPage ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center">
              <div className="max-w-sm">
                <LayoutTemplate className="mx-auto h-8 w-8 text-[#7A7B86]" />
                <p className="font-display mt-3 text-sm font-semibold text-[#F4F3EE]">
                  Select or create a landing page
                </p>
              </div>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden">
              {/* Editor toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.09] bg-[#08080A] px-4 py-2.5 sm:px-5">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={selectedPage.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setPages((prev) =>
                        prev.map((p) =>
                          p.id === selectedPage.id ? { ...p, title } : p
                        )
                      );
                    }}
                    onBlur={() =>
                      void handleUpdatePage(selectedPage.id, {
                        title: selectedPage.title,
                      })
                    }
                    className="min-w-0 max-w-full rounded-[4px] border border-white/[0.12] bg-[#0F0F13] px-2.5 py-1 text-xs font-semibold text-[#F4F3EE] outline-none focus:border-[#D4FF00]"
                  />
                  <span className="font-mono-tech text-[11px] text-[#7A7B86]">
                    /p/{selectedPage.slug}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex rounded-[4px] border border-white/[0.12] bg-[#0F0F13] p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewMobile(false)}
                      aria-label="Desktop preview"
                      className={`rounded-[3px] p-1 ${
                        !previewMobile ? "bg-[#F4F3EE] text-[#08080A]" : "text-[#8E9099]"
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMobile(true)}
                      aria-label="Mobile preview"
                      className={`rounded-[3px] p-1 ${
                        previewMobile ? "bg-[#F4F3EE] text-[#08080A]" : "text-[#8E9099]"
                      }`}
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void handleUpdatePage(selectedPage.id, {
                        status:
                          selectedPage.status === "published"
                            ? "draft"
                            : "published",
                      })
                    }
                    className={`inline-flex items-center gap-1 rounded-[4px] px-3 py-1.5 text-xs font-semibold ${
                      selectedPage.status === "published"
                        ? "bg-[#00C47D] text-[#08080A]"
                        : "bg-[#F4F3EE] text-[#08080A] hover:bg-[#D4FF00]"
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>
                      {selectedPage.status === "published"
                        ? "Published (Unpublish)"
                        : "Publish"}
                    </span>
                  </button>

                  {selectedPage.status === "published" && (
                    <Link
                      href={`/p/${selectedPage.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-[4px] border border-white/[0.14] bg-[#0F0F13] px-2.5 py-1.5 text-xs font-medium text-[#F4F3EE] hover:border-white/30"
                    >
                      <span>View live</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>

              <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
                {/* Block controls */}
                <div className="space-y-4 overflow-y-auto border-b border-white/[0.09] bg-[#08080A] p-4 lg:col-span-5 lg:border-b-0 lg:border-r">
                  <div>
                    <p className="font-mono-tech mb-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[#7A7B86]">
                      Add Block
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { type: "hero", label: "Hero" },
                          { type: "text", label: "Text" },
                          { type: "image", label: "Image" },
                          { type: "form_embed", label: "Embed Form" },
                          { type: "cta", label: "CTA" },
                        ] as const
                      ).map((b) => (
                        <button
                          key={b.type}
                          type="button"
                          onClick={() => handleAddBlock(b.type)}
                          className="rounded-[4px] border border-white/[0.12] bg-[#0F0F13] px-2.5 py-1 text-xs font-medium text-[#F4F3EE] transition hover:border-[#D4FF00]/60 hover:text-[#D4FF00]"
                        >
                          + {b.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {selectedPage.blocks.map((blk) => (
                      <div
                        key={blk.id}
                        className="space-y-2 rounded-[6px] border border-white/[0.1] bg-[#0F0F13] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#A4A6B0]">
                            {blk.type.replace("_", " ")}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveBlock(blk.id)}
                            className="text-[#FF6B47] hover:underline"
                          >
                            Remove
                          </button>
                        </div>

                        {blk.type === "hero" && (
                          <>
                            <input
                              type="text"
                              value={String(blk.data.headline || "")}
                              onChange={(e) =>
                                handleUpdateBlockData(blk.id, {
                                  headline: e.target.value,
                                })
                              }
                              placeholder="Headline"
                              className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-1.5 text-[#F4F3EE]"
                            />
                            <input
                              type="text"
                              value={String(blk.data.subheadline || "")}
                              onChange={(e) =>
                                handleUpdateBlockData(blk.id, {
                                  subheadline: e.target.value,
                                })
                              }
                              placeholder="Subheadline"
                              className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-1.5 text-[#F4F3EE]"
                            />
                          </>
                        )}

                        {blk.type === "text" && (
                          <>
                            <input
                              type="text"
                              value={String(blk.data.heading || "")}
                              onChange={(e) =>
                                handleUpdateBlockData(blk.id, {
                                  heading: e.target.value,
                                })
                              }
                              placeholder="Section heading"
                              className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-1.5 text-[#F4F3EE]"
                            />
                            <textarea
                              rows={3}
                              value={String(blk.data.body || "")}
                              onChange={(e) =>
                                handleUpdateBlockData(blk.id, {
                                  body: e.target.value,
                                })
                              }
                              className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] p-2 text-[#F4F3EE]"
                            />
                          </>
                        )}

                        {blk.type === "image" && (
                          <>
                            <input
                              type="url"
                              value={String(blk.data.url || "")}
                              onChange={(e) =>
                                handleUpdateBlockData(blk.id, {
                                  url: e.target.value,
                                })
                              }
                              placeholder="https://.../image.png"
                              className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-1.5 text-[#F4F3EE]"
                            />
                            <input
                              type="text"
                              value={String(blk.data.caption || "")}
                              onChange={(e) =>
                                handleUpdateBlockData(blk.id, {
                                  caption: e.target.value,
                                })
                              }
                              placeholder="Caption"
                              className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-1.5 text-[#F4F3EE]"
                            />
                          </>
                        )}

                        {blk.type === "form_embed" && (
                          <select
                            value={String(blk.data.share_id || "")}
                            onChange={(e) => {
                              const picked = forms.find(
                                (f) => f.share_id === e.target.value
                              );
                              handleUpdateBlockData(blk.id, {
                                share_id: e.target.value,
                                title: picked?.title || "Form",
                              });
                            }}
                            className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-1.5 text-[#F4F3EE]"
                          >
                            <option value="">Select published form...</option>
                            {forms.map((f) => (
                              <option key={f.id} value={f.share_id || ""}>
                                {f.title}
                              </option>
                            ))}
                          </select>
                        )}

                        {blk.type === "cta" && (
                          <>
                            <input
                              type="text"
                              value={String(blk.data.label || "")}
                              onChange={(e) =>
                                handleUpdateBlockData(blk.id, {
                                  label: e.target.value,
                                })
                              }
                              placeholder="Button label"
                              className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-1.5 text-[#F4F3EE]"
                            />
                            <input
                              type="url"
                              value={String(blk.data.url || "")}
                              onChange={(e) =>
                                handleUpdateBlockData(blk.id, {
                                  url: e.target.value,
                                })
                              }
                              placeholder="https://..."
                              className="w-full rounded-[4px] border border-white/[0.12] bg-[#08080A] px-2.5 py-1.5 text-[#F4F3EE]"
                            />
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Canvas Preview */}
                <div className="bg-studio-dots flex justify-center overflow-y-auto p-4 sm:p-6 lg:col-span-7">
                  <div
                    className={`w-full rounded-[6px] border border-white/[0.14] bg-[#0F0F13] p-5 sm:p-8 transition-all ${
                      previewMobile ? "max-w-sm" : "max-w-2xl"
                    }`}
                  >
                    <div className="space-y-8">
                      {selectedPage.blocks.map((blk) => (
                        <div key={blk.id}>
                          {blk.type === "hero" && (
                            <div className="text-center">
                              <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F3EE]">
                                {String(blk.data.headline || "")}
                              </h2>
                              <p className="mt-2 text-sm text-[#A4A6B0]">
                                {String(blk.data.subheadline || "")}
                              </p>
                            </div>
                          )}
                          {blk.type === "text" && (
                            <div>
                              <h3 className="font-display text-base font-semibold text-[#F4F3EE]">
                                {String(blk.data.heading || "")}
                              </h3>
                              <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                                {String(blk.data.body || "")}
                              </p>
                            </div>
                          )}
                          {blk.type === "image" && (
                            <div>
                              {blk.data.url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={String(blk.data.url)}
                                  alt={String(blk.data.caption || "Page image")}
                                  className="w-full rounded-[4px] object-cover"
                                />
                              ) : (
                                <div className="rounded-[4px] border border-dashed border-white/[0.18] p-8 text-center text-xs text-[#8E9099]">
                                  Enter an image URL to preview
                                </div>
                              )}
                            </div>
                          )}
                          {blk.type === "form_embed" && (
                            <div className="rounded-[4px] border border-white/[0.12] bg-[#08080A] p-5 text-center">
                              <p className="font-display text-sm font-semibold text-[#F4F3EE]">
                                {String(blk.data.title || "Embedded Form")}
                              </p>
                              {blk.data.share_id ? (
                                <Link
                                  href={`/form/${blk.data.share_id}`}
                                  target="_blank"
                                  className="mt-3 inline-flex items-center gap-1.5 rounded-[4px] bg-[#F4F3EE] px-4 py-2 text-xs font-semibold text-[#08080A] hover:bg-[#D4FF00]"
                                >
                                  <span>Open interactive form</span>
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Link>
                              ) : (
                                <p className="mt-1 text-xs text-[#8E9099]">
                                  Choose a published form on the left
                                </p>
                              )}
                            </div>
                          )}
                          {blk.type === "cta" && (
                            <div className="text-center">
                              <span className="inline-block rounded-[4px] bg-[#F4F3EE] px-5 py-2.5 text-sm font-semibold text-[#08080A]">
                                {String(blk.data.label || "Learn more")}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
    </WorkspaceShell>
  );
}
