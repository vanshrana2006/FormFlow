"use client";

import React, { use, useEffect, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { ConversationalFormPlayer } from "@/components/respondent/ConversationalFormPlayer";
import { extractErrorMessage } from "@/lib/api";
import { isSafeAssetUrl, isSafeHttpUrl } from "@/lib/validation";
import { formsService } from "@/services/formsService";
import { platformService } from "@/services/platformService";
import type { LandingPage, PublicForm } from "@/types/form";

function EmbeddedFormBlock({ shareId }: { shareId: string }) {
  const [form, setForm] = useState<PublicForm | null>(null);
  useEffect(() => {
    formsService
      .getPublicForm(shareId)
      .then(setForm)
      .catch(() => setForm(null));
  }, [shareId]);

  if (!form) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E5E3] shadow-sm">
      <ConversationalFormPlayer form={form} mode="public" />
    </div>
  );
}

export default function PublicLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [page, setPage] = useState<LandingPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    platformService
      .getPublicPage(slug)
      .then(setPage)
      .catch((err) =>
        setError(extractErrorMessage(err, "Landing page not found."))
      )
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Loader2 className="h-5 w-5 animate-spin text-[#5E5E5E]" />
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F7F6] p-6 text-center">
        <Lock className="h-8 w-8 text-[#737373]" />
        <h1 className="mt-3 text-base font-semibold text-[#191919]">
          Page unavailable
        </h1>
        <p className="mt-1 text-sm text-[#737373]">{error}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] px-4 py-12">
      <div className="mx-auto max-w-3xl space-y-10">
        {page.blocks.map((blk) => (
          <section key={blk.id}>
            {blk.type === "hero" && (
              <div className="rounded-2xl bg-white p-10 text-center shadow-xs ring-1 ring-[#E5E5E3]">
                <h1 className="text-3xl font-bold text-[#191919]">
                  {String(blk.data.headline || page.title)}
                </h1>
                {Boolean(blk.data.subheadline) && (
                  <p className="mt-3 text-base text-[#5E5E5E]">
                    {String(blk.data.subheadline)}
                  </p>
                )}
              </div>
            )}
            {blk.type === "text" && (
              <div className="rounded-2xl bg-white p-8 shadow-xs ring-1 ring-[#E5E5E3]">
                <h2 className="text-lg font-semibold text-[#191919]">
                  {String(blk.data.heading || "")}
                </h2>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#5E5E5E]">
                  {String(blk.data.body || "")}
                </p>
              </div>
            )}
            {blk.type === "image" && isSafeAssetUrl(String(blk.data.url || "")) && (
              <figure className="overflow-hidden rounded-2xl bg-white shadow-xs ring-1 ring-[#E5E5E3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={String(blk.data.url)}
                  alt={String(blk.data.caption || "")}
                  className="w-full object-cover"
                />
                {Boolean(blk.data.caption) && (
                  <figcaption className="p-3 text-center text-xs text-[#737373]">
                    {String(blk.data.caption)}
                  </figcaption>
                )}
              </figure>
            )}
            {blk.type === "form_embed" && Boolean(blk.data.share_id) && (
              <EmbeddedFormBlock shareId={String(blk.data.share_id)} />
            )}
            {blk.type === "cta" && isSafeHttpUrl(String(blk.data.url || "")) && (
              <div className="text-center">
                <a
                  href={String(blk.data.url)}
                  rel="noopener noreferrer"
                  className="inline-block rounded-lg bg-[#191919] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2E2E2E]"
                >
                  {String(blk.data.label || "Continue")}
                </a>
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
