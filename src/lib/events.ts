import { normalizeAssignee, normalizeStatus } from "./normalize";
import type { Assignee, TaskStatus } from "./types";

// The live WS feed sends three event kinds (appendix). We parse each raw frame
// into one of these narrowed shapes; anything we don't recognize returns null and
// is ignored, so a malformed frame can't crash the subscription.

export interface TaskUpdatedEvent {
  kind: "task.updated";
  id: string;
  status: TaskStatus;
  updatedAt: number;
}

export interface TaskAssignedEvent {
  kind: "task.assigned";
  id: string;
  assignee: Assignee | null;
}

export interface AnnotationCreatedEvent {
  kind: "annotation.created";
  taskId: string;
  by: string;
  at: number;
}

export type TaskFeedEvent =
  | TaskUpdatedEvent
  | TaskAssignedEvent
  | AnnotationCreatedEvent;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function asNumber(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export function parseFeedEvent(raw: unknown): TaskFeedEvent | null {
  if (!isRecord(raw)) return null;
  const payload = isRecord(raw.payload) ? raw.payload : {};

  switch (raw.kind) {
    case "task.updated": {
      if (typeof payload.id !== "string") return null;
      return {
        kind: "task.updated",
        id: payload.id,
        status: normalizeStatus(payload.status),
        updatedAt: asNumber(payload.updatedAt),
      };
    }
    case "task.assigned": {
      if (typeof payload.id !== "string") return null;
      return {
        kind: "task.assigned",
        id: payload.id,
        assignee: normalizeAssignee(payload.assignee),
      };
    }
    case "annotation.created": {
      if (typeof payload.taskId !== "string") return null;
      return {
        kind: "annotation.created",
        taskId: payload.taskId,
        by: typeof payload.by === "string" ? payload.by : "unknown",
        at: asNumber(payload.at),
      };
    }
    default:
      return null;
  }
}
