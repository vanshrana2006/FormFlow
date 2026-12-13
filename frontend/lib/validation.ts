import type { Question } from "@/types/form";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[0-9\s().\-]{7,20}$/;

export function isEmptyAnswer(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string" && value.trim() === "") return true;
  if (Array.isArray(value) && value.length === 0) return true;
  if (
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value as Record<string, unknown>).length === 0
  ) {
    return true;
  }
  return false;
}

export function validateQuestionAnswer(
  question: Question,
  rawValue: unknown
): string | null {
  if (question.type === "statement") return null;

  if (isEmptyAnswer(rawValue)) {
    return question.required ? "Please fill this in before continuing." : null;
  }

  const settings = question.settings || {};

  switch (question.type) {
    case "short_text":
    case "long_text": {
      if (typeof rawValue !== "string") return "Please enter text.";
      const trimmed = rawValue.trim();
      if (!trimmed && question.required) {
        return "Please fill this in before continuing.";
      }
      const maxLen =
        typeof settings.max_length === "number" ? settings.max_length : null;
      if (maxLen !== null && trimmed.length > maxLen) {
        return `Maximum ${maxLen} characters allowed (currently ${trimmed.length}).`;
      }
      return null;
    }

    case "email": {
      if (typeof rawValue !== "string") return "Please enter a valid email address.";
      if (!EMAIL_REGEX.test(rawValue.trim())) {
        return "Hmm... that email doesn't look right.";
      }
      return null;
    }

    case "phone": {
      if (typeof rawValue !== "string") return "Please enter a valid phone number.";
      const cleaned = rawValue.trim();
      const digits = cleaned.replace(/\D/g, "");
      if (!PHONE_REGEX.test(cleaned) || digits.length < 7 || digits.length > 15) {
        return "Please enter a valid phone number (7–15 digits).";
      }
      return null;
    }

    case "website": {
      if (typeof rawValue !== "string") return "Please enter a valid URL.";
      try {
        const parsed = new URL(rawValue.trim());
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          return "URL must start with http:// or https://.";
        }
        return null;
      } catch {
        return "Please enter a valid URL starting with https:// or http://.";
      }
    }

    case "date": {
      if (typeof rawValue !== "string") return "Please choose a valid date.";
      const d = rawValue.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
        return "Please choose a valid date.";
      }
      if (settings.min_date && d < String(settings.min_date)) {
        return `Date must be on or after ${settings.min_date}.`;
      }
      if (settings.max_date && d > String(settings.max_date)) {
        return `Date must be on or before ${settings.max_date}.`;
      }
      return null;
    }

    case "number": {
      const strVal = String(rawValue).trim();
      if (strVal === "" || isNaN(Number(strVal))) {
        return "Please enter a valid number.";
      }
      const num = Number(strVal);
      if (!Number.isFinite(num)) {
        return "Please enter a finite number.";
      }
      const minVal =
        typeof settings.min_value === "number" ? settings.min_value : null;
      const maxVal =
        typeof settings.max_value === "number" ? settings.max_value : null;
      if (minVal !== null && num < minVal) {
        return `Value must be at least ${minVal}.`;
      }
      if (maxVal !== null && num > maxVal) {
        return `Value must be at most ${maxVal}.`;
      }
      return null;
    }

    case "multiple_choice":
    case "dropdown":
    case "picture_choice": {
      if (typeof rawValue !== "string") return "Please select an option.";
      const valid = question.options.some((opt) => opt.value === rawValue);
      return valid ? null : "Please select one of the available options.";
    }

    case "checkbox": {
      if (!Array.isArray(rawValue)) return "Please select one or more options.";
      if (question.required && rawValue.length === 0) {
        return "Please select at least one option.";
      }
      const minSel =
        typeof settings.min_selections === "number"
          ? settings.min_selections
          : null;
      const maxSel =
        typeof settings.max_selections === "number"
          ? settings.max_selections
          : null;
      if (minSel !== null && rawValue.length < minSel) {
        return `Please select at least ${minSel} option(s).`;
      }
      if (maxSel !== null && rawValue.length > maxSel) {
        return `Please select at most ${maxSel} option(s).`;
      }
      return null;
    }

    case "ranking": {
      if (!Array.isArray(rawValue) || rawValue.length !== question.options.length) {
        return "Please arrange all options in your preferred order.";
      }
      return null;
    }

    case "yes_no": {
      if (rawValue !== "yes" && rawValue !== "no") {
        return "Please select Yes or No.";
      }
      return null;
    }

    case "legal": {
      if (question.required && rawValue !== "accepted") {
        return "You must accept to continue.";
      }
      return null;
    }

    case "rating": {
      const num = Number(rawValue);
      const scale =
        typeof settings.rating_scale === "number" ? settings.rating_scale : 5;
      if (!Number.isInteger(num) || num < 1 || num > scale) {
        return `Please choose a rating between 1 and ${scale}.`;
      }
      return null;
    }

    case "opinion_scale": {
      const num = Number(rawValue);
      const minV = typeof settings.min_value === "number" ? settings.min_value : 1;
      const maxV = typeof settings.max_value === "number" ? settings.max_value : 10;
      if (!Number.isInteger(num) || num < minV || num > maxV) {
        return `Please choose a value between ${minV} and ${maxV}.`;
      }
      return null;
    }

    case "nps": {
      const num = Number(rawValue);
      if (!Number.isInteger(num) || num < 0 || num > 10) {
        return "Please choose a score from 0 to 10.";
      }
      return null;
    }

    case "file_upload": {
      const obj = rawValue as { asset_id?: string } | null;
      if (!obj || !obj.asset_id) {
        return "Please upload a file.";
      }
      return null;
    }

    case "address": {
      const addr = rawValue as Record<string, string>;
      if (question.required && (!addr.street?.trim() || !addr.city?.trim())) {
        return "Street address and city are required.";
      }
      return null;
    }

    case "matrix": {
      const mat = rawValue as Record<string, string>;
      const rows = Array.isArray(settings.rows) ? settings.rows : [];
      if (question.required && rows.some((r) => !mat[r])) {
        return "Please select a choice for each row.";
      }
      return null;
    }

    default:
      return null;
  }
}

export function getThemeFontClass(fontFamily?: string): string {
  switch (fontFamily) {
    case "Plus Jakarta Sans":
      return "font-[family-name:var(--font-jakarta)]";
    case "Lora":
      return "font-[family-name:var(--font-lora)]";
    case "JetBrains Mono":
      return "font-[family-name:var(--font-mono)]";
    default:
      return "font-[family-name:var(--font-inter)]";
  }
}

export function isDarkColor(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

export function isSafeHttpUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isSafeAssetUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("/api/uploads/")) return true;
  return isSafeHttpUrl(trimmed);
}
