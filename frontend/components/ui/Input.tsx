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
        className="block text-xs font-medium text-[#4A5060]"
      >
        {children}
      </label>
      {hint && <span className="text-[11px] text-[#747B8C]">{hint}</span>}
    </div>
  );
}

export function TextInput({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-xl border border-[#E2E6F0] bg-white px-3.5 py-2 text-sm text-[#171923] shadow-[0_1px_2px_rgba(23,25,35,0.03)] outline-none transition placeholder:text-[#9AA1B2] hover:border-[#CBD2E1] focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-[#F8F9FC] disabled:text-[#747B8C] ${className}`}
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
      className={`w-full resize-none rounded-xl border border-[#E2E6F0] bg-white px-3.5 py-2 text-sm text-[#171923] shadow-[0_1px_2px_rgba(23,25,35,0.03)] outline-none transition placeholder:text-[#9AA1B2] hover:border-[#CBD2E1] focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-[#F8F9FC] disabled:text-[#747B8C] ${className}`}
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
      className={`rounded-xl border border-[#E2E6F0] bg-white px-3 py-2 text-xs font-medium text-[#171923] shadow-[0_1px_2px_rgba(23,25,35,0.03)] outline-none transition hover:border-[#CBD2E1] focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 disabled:bg-[#F8F9FC] ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}
