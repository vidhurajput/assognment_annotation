import { createSelector } from "@reduxjs/toolkit";
import type { Task, TaskStatus } from "@/lib/types";
import { TASK_STATUSES } from "@/lib/types";
import type { RootState } from "./index";
import { tasksAdapterSelectors } from "./tasksSlice";

// Base slices of state. Everything downstream is memoized off these.
export const selectAllTasks = tasksAdapterSelectors.selectAll;

const selectUi = (s: RootState) => s.ui;
export const selectTypeFilter = (s: RootState) => s.ui.typeFilter;
export const selectStatusFilter = (s: RootState) => s.ui.statusFilter;
export const selectSearch = (s: RootState) => s.ui.search;

// 1. Filter by type, status, and a case-insensitive title/id search.
export const selectFilteredTasks = createSelector(
  [selectAllTasks, selectTypeFilter, selectStatusFilter, selectSearch],
  (tasks, typeFilter, statusFilter, search) => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.id.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  },
);

// 2. Sort. Copy first — Array.prototype.sort mutates, and these arrays are owned
// by the store. (This is exactly the bug planted in TaskTicker.tsx.)
export const selectSortedTasks = createSelector(
  [selectFilteredTasks, (s: RootState) => s.ui.sortKey, (s: RootState) => s.ui.sortDir],
  (tasks, sortKey, sortDir) => {
    const sign = sortDir === "asc" ? 1 : -1;
    return [...tasks].sort((a, b) => {
      if (sortKey === "title") return sign * a.title.localeCompare(b.title);
      const av = a[sortKey];
      const bv = b[sortKey];
      return sign * (av - bv);
    });
  },
);

export const selectFilteredCount = createSelector(
  [selectFilteredTasks],
  (tasks) => tasks.length,
);

export const selectPageCount = createSelector(
  [selectFilteredCount, (s: RootState) => s.ui.pageSize],
  (count, pageSize) => Math.max(1, Math.ceil(count / pageSize)),
);

// 3. Paginate the sorted result. Clamp the page so an out-of-range page (e.g. after
// filtering shrank the list) still returns the last valid slice instead of empty.
export const selectVisibleTasks = createSelector(
  [selectSortedTasks, selectUi, selectPageCount],
  (tasks, ui, pageCount) => {
    const page = Math.min(ui.page, pageCount);
    const start = (page - 1) * ui.pageSize;
    return tasks.slice(start, start + ui.pageSize);
  },
);

export const selectSelectedTask = createSelector(
  [selectAllTasks, (s: RootState) => s.ui.selectedId],
  (tasks, selectedId): Task | undefined =>
    selectedId ? tasks.find((t) => t.id === selectedId) : undefined,
);

// Derived metric for the bonus chart: how many tasks sit in each status.
export const selectTasksPerStatus = createSelector([selectAllTasks], (tasks) => {
  const counts = Object.fromEntries(
    TASK_STATUSES.map((s) => [s, 0]),
  ) as Record<TaskStatus, number>;
  for (const t of tasks) counts[t.status] += 1;
  return counts;
});
