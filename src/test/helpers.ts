import type { Task, TaskStatus, TaskType } from "@/lib/types";
import { makeStore, type AppStore } from "@/store";
import { loadTasksPage } from "@/store/tasksSlice";

interface TaskOverrides {
  title?: string;
  type?: TaskType;
  status?: TaskStatus;
  annotationCount?: number;
  updatedAt?: number;
  assignee?: Task["assignee"];
}

// Build a fully-formed domain Task for tests without going through normalization.
export function makeTask(id: string, over: TaskOverrides = {}): Task {
  const base = {
    id,
    title: over.title ?? `Task ${id}`,
    status: over.status ?? "todo",
    assignee: over.assignee ?? null,
    annotationCount: over.annotationCount ?? 0,
    updatedAt: over.updatedAt ?? 1_000,
    meta: {},
  };
  const type = over.type ?? "image";
  if (type === "unknown") return { ...base, type, rawType: "video" };
  return { ...base, type };
}

// Fresh store seeded with tasks by faking a fulfilled page load.
export function storeWith(tasks: Task[], total = tasks.length): AppStore {
  const store = makeStore();
  store.dispatch(
    loadTasksPage.fulfilled(
      { page: 1, pageSize: 20, total, tasks, dropped: 0 },
      "test-request-id",
      1,
    ),
  );
  return store;
}
