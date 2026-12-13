"use client";

import React, { use, useEffect, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { ConversationalFormPlayer } from "@/components/respondent/ConversationalFormPlayer";
import { extractErrorMessage } from "@/lib/api";
import { formsService } from "@/services/formsService";
import type { PublicForm } from "@/types/form";

export default function PublicFormPage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = use(params);

  const [form, setForm] = useState<PublicForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        const data = await formsService.getPublicForm(shareId);
        if (active) setForm(data);
      } catch (err) {
        if (active) {
          setError(
            extractErrorMessage(
              err,
              "This form is unavailable or no longer published."
            )
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [shareId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08080A]">
        <div className="font-mono-tech flex items-center gap-2.5 rounded-[4px] border border-white/[0.14] bg-[#0F0F13] px-4 py-2 text-xs uppercase tracking-[0.14em] text-[#CBD5E1]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D4FF00]" />
          <span>Loading form...</span>
        </div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cosmos p-6 text-center">
        <div className="max-w-md rounded-[6px] border border-white/[0.14] bg-[#0F0F13] p-8 shadow-2xl">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[4px] border border-white/[0.12] bg-[#15151B] text-[#D4FF00]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-display mt-4 text-lg font-semibold text-[#F4F3EE]">
            Form unavailable
          </h1>
          <p className="mt-2 text-sm text-[#8E9099]">
            {error || "This form is either unpublished or does not exist."}
          </p>
        </div>
      </div>
    );
  }

  return <ConversationalFormPlayer form={form} mode="public" />;
}
