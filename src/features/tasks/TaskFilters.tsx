"use client";

import { statusLabel, typeLabel } from "@/lib/format";
import { KNOWN_TASK_TYPES, TASK_STATUSES } from "@/lib/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  setSearch,
  setSort,
  setStatusFilter,
  setTypeFilter,
  type SortKey,
} from "@/store/uiSlice";

// The type dropdown lists the known types plus "unknown" so the surprise "video"
// tasks (normalized to unknown) are still filterable.
const TYPE_OPTIONS = [...KNOWN_TASK_TYPES, "unknown"] as const;

const SORT_OPTIONS: { value: `${SortKey}:${"asc" | "desc"}`; label: string }[] = [
  { value: "updatedAt:desc", label: "Newest first" },
  { value: "updatedAt:asc", label: "Oldest first" },
  { value: "annotationCount:desc", label: "Most annotations" },
  { value: "title:asc", label: "Title A–Z" },
];

const selectClass = "rounded border border-gray-300 bg-white px-2 py-1 text-sm";

export function TaskFilters() {
  const dispatch = useAppDispatch();
  const { typeFilter, statusFilter, search, sortKey, sortDir } = useAppSelector((s) => s.ui);

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex flex-col gap-1 text-xs text-gray-500">
        Search
        <input
          type="search"
          value={search}
          placeholder="Title or id…"
          onChange={(e) => dispatch(setSearch(e.target.value))}
          className={`${selectClass} w-48`}
        />
      </label>

      <label className="flex flex-col gap-1 text-xs text-gray-500">
        Type
        <select
          value={typeFilter}
          onChange={(e) =>
            dispatch(setTypeFilter(e.target.value as typeof typeFilter))
          }
          className={selectClass}
        >
          <option value="all">All types</option>
          {TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>
              {typeLabel(t)}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-xs text-gray-500">
        Status
        <select
          value={statusFilter}
          onChange={(e) =>
            dispatch(setStatusFilter(e.target.value as typeof statusFilter))
          }
          className={selectClass}
        >
          <option value="all">All statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-xs text-gray-500">
        Sort
        <select
          value={`${sortKey}:${sortDir}`}
          onChange={(e) => {
            const [key, dir] = e.target.value.split(":") as [SortKey, "asc" | "desc"];
            dispatch(setSort({ key, dir }));
          }}
          className={selectClass}
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
