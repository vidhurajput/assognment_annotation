"use client";

import { statusLabel } from "@/lib/format";
import type { TaskStatus } from "@/lib/types";
import { useAppSelector } from "@/store/hooks";
import { selectTasksPerStatus } from "@/store/selectors";

// Bonus: tasks-per-status as a plain CSS bar chart. Reads a memoized selector, so
// it only recomputes when the underlying task set changes.
export function StatusChart() {
  const counts = useAppSelector(selectTasksPerStatus);
  const entries = (Object.entries(counts) as [TaskStatus, number][]).filter(
    ([, n]) => n > 0,
  );
  const max = Math.max(1, ...entries.map(([, n]) => n));

  if (entries.length === 0) return null;

  return (
    <div className="space-y-1.5">
      {entries.map(([status, n]) => (
        <div key={status} className="flex items-center gap-2 text-xs">
          <span className="w-20 shrink-0 text-gray-500">{statusLabel(status)}</span>
          <div className="h-3 flex-1 rounded bg-gray-100">
            <div
              className="h-3 rounded bg-blue-400"
              style={{ width: `${(n / max) * 100}%` }}
            />
          </div>
          <span className="w-6 text-right tabular-nums text-gray-600">{n}</span>
        </div>
      ))}
    </div>
  );
}
