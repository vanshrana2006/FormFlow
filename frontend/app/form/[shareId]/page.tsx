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
      <div className="flex min-h-screen items-center justify-center bg-[#05050A]">
        <div className="flex items-center gap-2.5 rounded-full border border-white/[0.1] bg-[#0D1020]/90 px-4 py-2 text-sm text-[#CBD5E1] backdrop-blur-xl">
          <Loader2 className="h-4 w-4 animate-spin text-[#A78BFA]" />
          <span>Loading form...</span>
        </div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cosmos p-6 text-center">
        <div className="max-w-md rounded-2xl border border-white/[0.12] bg-[#0D1020]/85 p-8 backdrop-blur-xl shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.06] text-[#C4B5FD]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-white">
            Form unavailable
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8]">
            {error || "This form is either unpublished or does not exist."}
          </p>
        </div>
      </div>
    );
  }

  return <ConversationalFormPlayer form={form} mode="public" />;
}
