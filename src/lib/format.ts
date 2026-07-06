import type { TaskStatus, TaskType } from "./types";

// Human labels for the canonical enums. Keeping them in one place means the UI
// never re-derives display strings ad hoc.
const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  in_progress: "In progress",
  qa: "QA",
  blocked: "Blocked",
  done: "Done",
  unknown: "Unknown",
};

export function statusLabel(status: TaskStatus): string {
  return STATUS_LABELS[status];
}

export function typeLabel(type: TaskType): string {
  return type === "unknown" ? "Unknown" : type[0].toUpperCase() + type.slice(1);
}

// "x ago" relative to a passed-in `now`, so the caller controls the clock (one
// ticking source) rather than each call reading Date.now() independently.
export function formatRelative(from: number, now: number): string {
  if (!from) return "unknown";
  const secs = Math.max(0, Math.floor((now - from) / 1000));
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
