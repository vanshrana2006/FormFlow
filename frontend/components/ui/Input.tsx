"use client";

import React from "react";

export function FieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-1.5 flex items-center justify-between">
      <label
        htmlFor={htmlFor}
        className="block text-xs font-medium text-[#CBD5E1]"
      >
        {children}
      </label>
      {hint && <span className="text-[11px] text-[#94A3B8]">{hint}</span>}
    </div>
  );
}

export function TextInput({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-xl border border-white/[0.12] bg-[#0B0E1D]/90 px-3.5 py-2 text-sm text-[#F8FAFC] shadow-2xs outline-none transition placeholder:text-[#64748B] hover:border-white/[0.22] focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 disabled:bg-[#090B16] disabled:text-[#64748B] ${className}`}
      {...props}
    />
  );
}

export function TextArea({
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`w-full resize-none rounded-xl border border-white/[0.12] bg-[#0B0E1D]/90 px-3.5 py-2 text-sm text-[#F8FAFC] shadow-2xs outline-none transition placeholder:text-[#64748B] hover:border-white/[0.22] focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 disabled:bg-[#090B16] disabled:text-[#64748B] ${className}`}
      {...props}
    />
  );
}

export function SelectInput({
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`rounded-xl border border-white/[0.12] bg-[#0B0E1D] px-3 py-2 text-xs font-medium text-[#F8FAFC] shadow-2xs outline-none transition hover:border-white/[0.22] focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/25 disabled:bg-[#090B16] ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}
