import type { Assignee, Task, TaskMeta, TaskStatus } from "./types";

// ---------------------------------------------------------------------------
// Turning the deliberately-messy wire payload into a clean Task.
//
// Guiding rules (see DECISIONS.md):
//  - Never throw on a single bad record. One garbage row must not sink the page.
//  - Never silently drop data. If we can't classify something we keep the raw
//    value ("unknown" type keeps rawType, unmapped status becomes "unknown").
//  - The one thing we *do* drop is a record with no usable id, because it can't
//    be keyed in the entity adapter. normalizeTasks reports how many it dropped.
// ---------------------------------------------------------------------------

// Wire status -> canonical status. Compared case-insensitively after trimming.
const STATUS_MAP: Record<string, TaskStatus> = {
  todo: "todo",
  in_progress: "in_progress",
  inprogress: "in_progress",
  qa: "qa",
  blocked: "blocked",
  done: "done",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function normalizeStatus(raw: unknown): TaskStatus {
  if (typeof raw !== "string") return "unknown";
  const key = raw.trim().toLowerCase();
  return STATUS_MAP[key] ?? "unknown";
}

// annotationCount arrives as a number or a numeric string. Coerce and guard NaN.
function normalizeCount(raw: unknown): number {
  const n = typeof raw === "string" ? Number(raw) : raw;
  return typeof n === "number" && Number.isFinite(n) ? n : 0;
}

// updatedAt is epoch-ms or an ISO string. Collapse both to epoch-ms. An
// unparseable value becomes 0 so it sorts to the bottom rather than crashing.
function normalizeTimestamp(raw: unknown): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
  if (typeof raw === "string") {
    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

// assignee is {id,name} or null. Anything that isn't a well-formed pair is null.
export function normalizeAssignee(raw: unknown): Assignee | null {
  if (!isRecord(raw)) return null;
  const { id, name } = raw;
  if (typeof id === "string" && typeof name === "string") return { id, name };
  return null;
}

function normalizeMeta(raw: unknown): TaskMeta {
  return isRecord(raw) ? raw : {};
}

// Build the discriminated-union `type` field, preserving unknown types verbatim.
function typeFields(raw: unknown): Pick<Task, "type"> | { type: "unknown"; rawType: string } {
  if (raw === "image" || raw === "audio" || raw === "text") return { type: raw };
  return { type: "unknown", rawType: typeof raw === "string" ? raw : String(raw) };
}

/**
 * Normalize one raw task. Returns null when the record has no usable id, since a
 * task we can't key is worse than a task we don't show.
 */
export function normalizeTask(raw: unknown): Task | null {
  if (!isRecord(raw)) return null;

  const id = raw.id;
  if (typeof id !== "string" || id.length === 0) return null;

  const title = typeof raw.title === "string" ? raw.title : "(untitled)";

  const base = {
    id,
    title,
    status: normalizeStatus(raw.status),
    assignee: normalizeAssignee(raw.assignee),
    annotationCount: normalizeCount(raw.annotationCount),
    updatedAt: normalizeTimestamp(raw.updatedAt),
    meta: normalizeMeta(raw.meta),
  };

  // Spread order matters: typeFields owns the `type` (and possibly `rawType`) keys.
  return { ...base, ...typeFields(raw.type) } as Task;
}

export interface NormalizeResult {
  tasks: Task[];
  /** How many records we dropped for lacking a usable id. */
  dropped: number;
}

export function normalizeTasks(raw: unknown): NormalizeResult {
  if (!Array.isArray(raw)) return { tasks: [], dropped: 0 };

  const tasks: Task[] = [];
  let dropped = 0;
  for (const item of raw) {
    const task = normalizeTask(item);
    if (task) tasks.push(task);
    else dropped += 1;
  }
  return { tasks, dropped };
}
