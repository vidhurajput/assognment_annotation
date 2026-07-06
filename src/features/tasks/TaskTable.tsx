"use client";

import { useNow } from "@/hooks/useNow";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectAllTasks,
  selectFilteredCount,
  selectVisibleTasks,
} from "@/store/selectors";
import { loadTasksPage } from "@/store/tasksSlice";
import { selectTask } from "@/store/uiSlice";
import { Pagination } from "./Pagination";
import { TaskRow } from "./TaskRow";

const HEADERS = ["Task", "Type", "Status", "Assignee", "Ann.", "Updated"];

export function TaskTable() {
  const dispatch = useAppDispatch();
  const now = useNow(1000);

  const visible = useAppSelector(selectVisibleTasks);
  const filteredCount = useAppSelector(selectFilteredCount);
  const loadedCount = useAppSelector(selectAllTasks).length;
  const selectedId = useAppSelector((s) => s.ui.selectedId);
  const { status, error, source, stale, total, dropped } = useAppSelector((s) => s.tasks);

  const hasData = loadedCount > 0;
  // total comes only from a successful loadTasksPage; if the initial page load
  // never succeeded (e.g. server was down) but tasks trickled in via the live
  // feed's lazy-load path, total is still 0 — don't show a count smaller than
  // what's actually loaded.
  const knownTotal = Math.max(total, loadedCount);
  const canLoadMore = loadedCount < knownTotal;

  // Loading / error before we have anything to show — show the failure, don't hide it.
  if (status === "loading" && !hasData) {
    return <div className="p-6 text-sm text-gray-500">Loading tasks…</div>;
  }
  if (status === "failed" && !hasData) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-600">Couldn’t load tasks: {error}</p>
        <button
          type="button"
          onClick={() => dispatch(loadTasksPage(1))}
          className="mt-2 rounded border border-gray-300 px-3 py-1 text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Honest banners: cached/stale, background refresh failure, dropped records. */}
      {source === "cache" && stale && (
        <div className="bg-amber-50 px-3 py-1.5 text-xs text-amber-800">
          Showing cached data — revalidating…
        </div>
      )}
      {status === "failed" && hasData && (
        <div className="flex items-center justify-between gap-2 bg-red-50 px-3 py-1.5 text-xs text-red-700">
          <span>Live refresh failed ({error}). Showing last known data.</span>
          <button
            type="button"
            onClick={() => dispatch(loadTasksPage(1))}
            className="shrink-0 rounded border border-red-300 px-2 py-0.5"
          >
            Retry
          </button>
        </div>
      )}
      {dropped > 0 && (
        <div className="bg-gray-100 px-3 py-1.5 text-xs text-gray-500">
          {dropped} malformed record{dropped > 1 ? "s" : ""} skipped.
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto">
        {filteredCount === 0 ? (
          <div className="p-6 text-sm text-gray-500">
            No tasks match the current filters.
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 bg-gray-100 text-xs uppercase text-gray-500">
              <tr>
                {HEADERS.map((h) => (
                  <th key={h} className="px-3 py-2 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  now={now}
                  selected={task.id === selectedId}
                  onSelect={(id) => dispatch(selectTask(id))}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="space-y-2 border-t border-gray-200 p-3">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>
            {filteredCount} shown · {loadedCount} of {knownTotal} loaded
          </span>
          <button
            type="button"
            disabled={!canLoadMore || status === "loading"}
            onClick={() => dispatch(loadTasksPage(Math.floor(loadedCount / 20) + 1))}
            className="rounded border border-gray-300 px-2 py-1 disabled:opacity-40"
          >
            {status === "loading" ? "Loading…" : "Load more"}
          </button>
        </div>
        <Pagination />
      </div>
    </div>
  );
}
