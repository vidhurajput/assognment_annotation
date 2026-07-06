// Clean internal domain model. Nothing in here mirrors the wire format directly —
// the messy server shapes get narrowed into these types by normalize.ts.

export interface Assignee {
  id: string;
  name: string;
}

// meta is free-form on the wire ({priority,note} or {}). We keep the whole object
// rather than pick fields off it, so we never silently drop data we didn't expect.
export type TaskMeta = Record<string, unknown>;

// The wire sends: in_progress | InProgress | done | QA | todo | BLOCKED, plus whatever
// else drifts in. We collapse casing/spelling into this closed set; "unknown" is the
// documented escape hatch so a surprise value never becomes an untyped string.
export type TaskStatus =
  | "todo"
  | "in_progress"
  | "qa"
  | "blocked"
  | "done"
  | "unknown";

export const TASK_STATUSES: readonly TaskStatus[] = [
  "todo",
  "in_progress",
  "qa",
  "blocked",
  "done",
  "unknown",
];

export type KnownTaskType = "image" | "audio" | "text";

export const KNOWN_TASK_TYPES: readonly KnownTaskType[] = ["image", "audio", "text"];

interface BaseTask {
  id: string;
  title: string;
  status: TaskStatus;
  assignee: Assignee | null;
  annotationCount: number;
  // Always normalized to epoch-ms so sorting/formatting has one representation.
  updatedAt: number;
  meta: TaskMeta;
}

// Discriminated union on `type`. Today the known variants carry no extra fields, but
// modelling it as a union (not a string) means adding image-only or audio-only fields
// later is a type change, not a refactor. The "unknown" variant keeps the original
// string in `rawType` so an unexpected type (e.g. "video") is preserved, not erased.
export type Task =
  | (BaseTask & { type: "image" })
  | (BaseTask & { type: "audio" })
  | (BaseTask & { type: "text" })
  | (BaseTask & { type: "unknown"; rawType: string });

export type TaskType = Task["type"];
