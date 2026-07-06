import { API_BASE } from "./config";
import { normalizeTask, normalizeTasks } from "./normalize";
import type { Task } from "./types";

// Shape the mock returns from GET /api/tasks. `items` is untyped on purpose —
// it's the messy payload, so it stays `unknown` until normalize.ts vouches for it.
interface RawTasksPage {
  page: number;
  pageSize: number;
  total: number;
  items: unknown;
}

export interface TasksPage {
  page: number;
  pageSize: number;
  total: number;
  tasks: Task[];
  dropped: number;
}

export async function fetchTasksPage(
  page: number,
  pageSize: number,
  signal?: AbortSignal,
): Promise<TasksPage> {
  const url = `${API_BASE}/api/tasks?page=${page}&pageSize=${pageSize}`;
  const res = await fetch(url, { signal });
  if (!res.ok) {
    throw new Error(`Failed to load tasks (page ${page}): ${res.status}`);
  }
  const body = (await res.json()) as RawTasksPage;
  const { tasks, dropped } = normalizeTasks(body.items);
  return {
    page: body.page,
    pageSize: body.pageSize,
    total: body.total,
    tasks,
    dropped,
  };
}

// Used to lazily pull in a task the live feed references but we haven't loaded.
// Returns null on 404 (task genuinely gone) so callers can no-op instead of throw.
export async function fetchTaskById(id: string, signal?: AbortSignal): Promise<Task | null> {
  const res = await fetch(`${API_BASE}/api/tasks/${encodeURIComponent(id)}`, { signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to load task ${id}: ${res.status}`);
  return normalizeTask(await res.json());
}
