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
        className="font-mono-tech block text-[11px] uppercase tracking-[0.08em] text-[#A1A1AA]"
      >
        {children}
      </label>
      {hint && <span className="text-[11px] text-[#71717A]">{hint}</span>}
    </div>
  );
}

export function TextInput({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none transition placeholder:text-[#52525B] hover:border-white/[0.28] focus:border-[#D4FF00] disabled:opacity-50 ${className}`}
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
      className={`w-full resize-none rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3 py-2 text-sm text-[#F4F3EE] outline-none transition placeholder:text-[#52525B] hover:border-white/[0.28] focus:border-[#D4FF00] disabled:opacity-50 ${className}`}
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
      className={`rounded-[4px] border border-white/[0.14] bg-[#08080A] px-3 py-2 text-xs font-medium text-[#F4F3EE] outline-none transition hover:border-white/[0.28] focus:border-[#D4FF00] disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}
