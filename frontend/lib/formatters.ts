/**
 * Safely parse ISO timestamps from the backend as UTC even if a naive ISO string arrives.
 */
export function parseUtcTimestamp(isoDate: string): Date {
  if (!isoDate) return new Date(NaN);
  const trimmed = isoDate.trim();
  // Check if string already ends with Z or +/-HH:MM timezone offset
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  const normalized = hasTz ? trimmed : `${trimmed}Z`;
  return new Date(normalized);
}

export function formatRelativeTime(isoDate: string): string {
  const date = parseUtcTimestamp(isoDate);
  if (isNaN(date.getTime())) return "Unknown";

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 60000) return "Just now";

  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

export function formatDateTime(isoDate: string): string {
  const date = parseUtcTimestamp(isoDate);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
