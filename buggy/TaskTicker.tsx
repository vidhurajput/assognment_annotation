// buggy/TaskTicker.tsx  (FIXED — see DECISIONS.md "Part 2: Bug hunt" for the why of each fix)
import React, { useEffect, useMemo, useState } from "react";

type Task = { id: string; title: string; updatedAt: number };

export function TaskTicker({ apiBase }: { apiBase: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Only the state change matters (it forces a re-render so "x ago" refreshes); the
  // counter value is never read, so we don't bind it.
  const [, forceTick] = useState(0);

  // (A) Running clock. FIX: functional update. The old setTick(tick + 1) closed
  // over tick=0 from the first render (deps are []), so it only ever set 1 and the
  // clock froze. forceTick(t => t + 1) always increments the latest value.
  useEffect(() => {
    const id = setInterval(() => forceTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // (B) Refetch on selection change.
  // FIXES:
  //  - Guard the null selection (old code fetched /api/tasks/null on first render).
  //  - AbortController cancels the in-flight request when selection changes fast,
  //    so an older response can't overwrite a newer one (race condition).
  //  - Handle non-OK responses instead of pushing a 404 error body as a "task".
  //  - Immutable upsert: the old setTasks(prev => { prev.push(t); return prev; })
  //    mutated state and returned the SAME array reference, so React often skipped
  //    the re-render; it also appended duplicates on every reselect. We return a
  //    new array and replace-by-id.
  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    fetch(`${apiBase}/api/tasks/${selectedId}`, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((t: Task) => {
        setTasks((prev) => {
          const rest = prev.filter((x) => x.id !== t.id);
          return [...rest, t];
        });
      })
      .catch((err) => {
        if (err.name !== "AbortError") console.error("Failed to load task", err);
      });
    return () => controller.abort();
  }, [selectedId, apiBase]);

  // (C) Newest first. FIX: copy before sorting. Array.sort mutates in place, so the
  // old code reordered the state array during render — a mutation + render side
  // effect. useMemo copies and avoids re-sorting every render.
  const sorted = useMemo(
    () => [...tasks].sort((a, b) => b.updatedAt - a.updatedAt),
    [tasks],
  );

  return (
    <ul>
      {sorted.map((t) => (
        // FIX: key by stable id, not the array index.
        <li key={t.id} onClick={() => setSelectedId(t.id)}>
          {t.title} (updated {Math.floor((Date.now() - t.updatedAt) / 1000)}s ago)
        </li>
      ))}
    </ul>
  );
}
