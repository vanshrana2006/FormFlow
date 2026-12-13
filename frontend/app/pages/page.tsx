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
        <span className="tabular-nums rounded-full bg-white/[0.07] px-2.5 py-0.5 text-xs font-medium text-[#CBD5E1]">
          {pages.length}
        </span>
      }
      headerActions={
        <button
          type="button"
          onClick={() => void handleCreatePage()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#7C3AED] px-3.5 py-1.5 text-xs font-medium text-white shadow-2xs transition hover:brightness-110"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create page</span>
        </button>
      }
    >
      <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Pages List */}
          <aside className="w-60 shrink-0 overflow-y-auto border-r border-white/[0.1] bg-[#0D1020] p-3">
            <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Your Pages
            </p>
            {loading ? (
              <Loader2 className="m-4 h-4 w-4 animate-spin text-[#CBD5E1]" />
            ) : pages.length === 0 ? (
              <p className="px-2 text-xs text-[#94A3B8]">No pages yet.</p>
            ) : (
              <div className="space-y-1">
                {pages.map((p) => (
                  <div
                    key={p.id}
                    className={`group flex items-center justify-between rounded-lg px-2.5 py-2 text-xs ${
                      selectedId === p.id
                        ? "bg-white/[0.08] font-semibold text-[#F8FAFC]"
                        : "text-[#CBD5E1] hover:bg-[#080A16]"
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
                      className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-[#94A3B8] hover:text-rose-400"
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
                <LayoutTemplate className="mx-auto h-8 w-8 text-[#94A3B8]" />
                <p className="mt-3 text-sm font-semibold text-[#F8FAFC]">
                  Select or create a landing page
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col overflow-hidden">
              {/* Editor toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.1] bg-[#0D1020] px-5 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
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
                    className="rounded border border-white/[0.1] px-2.5 py-1 text-xs font-semibold"
                  />
                  <span className="text-xs text-[#94A3B8]">
                    /p/{selectedPage.slug}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex rounded-lg border border-white/[0.1] p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewMobile(false)}
                      aria-label="Desktop preview"
                      className={`rounded p-1 ${
                        !previewMobile ? "bg-white/[0.08]" : "text-[#94A3B8]"
                      }`}
                    >
                      <Monitor className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMobile(true)}
                      aria-label="Mobile preview"
                      className={`rounded p-1 ${
                        previewMobile ? "bg-white/[0.08]" : "text-[#94A3B8]"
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
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-white ${
                      selectedPage.status === "published"
                        ? "bg-emerald-700"
                        : "bg-[#7C3AED]"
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
                      className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-[#0D1020] px-2.5 py-1.5 text-xs font-medium text-[#F8FAFC] hover:bg-white/[0.08]"
                    >
                      <span>View live</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>

              <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
                {/* Block controls */}
                <div className="space-y-4 overflow-y-auto border-r border-white/[0.1] bg-[#0D1020] p-4 lg:col-span-5">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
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
                          className="rounded-lg border border-white/[0.1] px-2.5 py-1 text-xs font-medium text-[#F8FAFC] hover:border-[#8B5CF6]/55"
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
                        className="space-y-2 rounded-xl border border-white/[0.1] bg-[#0B0E1D] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold uppercase text-[#CBD5E1]">
                            {blk.type.replace("_", " ")}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveBlock(blk.id)}
                            className="text-rose-400 hover:underline"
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
                              className="w-full rounded border border-white/[0.1] bg-[#0D1020] px-2.5 py-1.5"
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
                              className="w-full rounded border border-white/[0.1] bg-[#0D1020] px-2.5 py-1.5"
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
                              className="w-full rounded border border-white/[0.1] bg-[#0D1020] px-2.5 py-1.5"
                            />
                            <textarea
                              rows={3}
                              value={String(blk.data.body || "")}
                              onChange={(e) =>
                                handleUpdateBlockData(blk.id, {
                                  body: e.target.value,
                                })
                              }
                              className="w-full rounded border border-white/[0.1] bg-[#0D1020] p-2"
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
                              className="w-full rounded border border-white/[0.1] bg-[#0D1020] px-2.5 py-1.5"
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
                              className="w-full rounded border border-white/[0.1] bg-[#0D1020] px-2.5 py-1.5"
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
                            className="w-full rounded border border-white/[0.1] bg-[#0D1020] px-2.5 py-1.5"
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
                              className="w-full rounded border border-white/[0.1] bg-[#0D1020] px-2.5 py-1.5"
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
                              className="w-full rounded border border-white/[0.1] bg-[#0D1020] px-2.5 py-1.5"
                            />
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Canvas Preview */}
                <div className="flex justify-center overflow-y-auto bg-white/[0.08] p-6 lg:col-span-7">
                  <div
                    className={`w-full rounded-2xl border border-white/[0.1] bg-[#0D1020] p-8 shadow-sm transition-all ${
                      previewMobile ? "max-w-sm" : "max-w-2xl"
                    }`}
                  >
                    <div className="space-y-8">
                      {selectedPage.blocks.map((blk) => (
                        <div key={blk.id}>
                          {blk.type === "hero" && (
                            <div className="text-center">
                              <h2 className="text-2xl font-bold text-[#F8FAFC]">
                                {String(blk.data.headline || "")}
                              </h2>
                              <p className="mt-2 text-sm text-[#CBD5E1]">
                                {String(blk.data.subheadline || "")}
                              </p>
                            </div>
                          )}
                          {blk.type === "text" && (
                            <div>
                              <h3 className="text-base font-semibold text-[#F8FAFC]">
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
                                  className="w-full rounded-xl object-cover"
                                />
                              ) : (
                                <div className="rounded-xl border border-dashed border-white/[0.18] p-8 text-center text-xs text-[#94A3B8]">
                                  Enter an image URL to preview
                                </div>
                              )}
                            </div>
                          )}
                          {blk.type === "form_embed" && (
                            <div className="rounded-xl border border-white/[0.1] bg-[#0B0E1D] p-5 text-center">
                              <p className="text-sm font-semibold text-[#F8FAFC]">
                                {String(blk.data.title || "Embedded Form")}
                              </p>
                              {blk.data.share_id ? (
                                <Link
                                  href={`/form/${blk.data.share_id}`}
                                  target="_blank"
                                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-medium text-white"
                                >
                                  <span>Open interactive form</span>
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Link>
                              ) : (
                                <p className="mt-1 text-xs text-[#94A3B8]">
                                  Choose a published form on the left
                                </p>
                              )}
                            </div>
                          )}
                          {blk.type === "cta" && (
                            <div className="text-center">
                              <span className="inline-block rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-semibold text-white">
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
