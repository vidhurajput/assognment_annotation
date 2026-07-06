"use client";

import { useEffect, useRef } from "react";
import { useTaskFeed } from "@/hooks/useTaskFeed";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { hydrateFromCache, loadTasksPage } from "@/store/tasksSlice";
import { TaskDetail } from "@/features/tasks/TaskDetail";
import { TaskFilters } from "@/features/tasks/TaskFilters";
import { TaskTable } from "@/features/tasks/TaskTable";
import { StatusChart } from "@/features/metrics/StatusChart";
import { FeedStatus } from "./FeedStatus";

export function Console() {
  const dispatch = useAppDispatch();
  const feedStatus = useTaskFeed();
  const source = useAppSelector((s) => s.tasks.source);
  const startedRef = useRef(false);

  useEffect(() => {
    // Guard against React 18 strict-mode double invoke.
    if (startedRef.current) return;
    startedRef.current = true;
    // Paint from cache first, then revalidate from the network.
    dispatch(hydrateFromCache());
    dispatch(loadTasksPage(1));
  }, [dispatch]);

  return (
    <div className="mx-auto flex h-screen max-w-7xl flex-col p-4">
      <header className="mb-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Annotation Activity Console</h1>
          <p className="text-xs text-gray-400">
            {source === "cache" ? "Cached view" : "Live view"} · updates in real time
          </p>
        </div>
        <FeedStatus status={feedStatus} />
      </header>

      <div className="mb-3">
        <TaskFilters />
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[1fr_minmax(320px,26rem)]">
        <section className="min-h-0 overflow-hidden rounded border border-gray-200 bg-white">
          <TaskTable />
        </section>
        <aside className="flex min-h-0 flex-col gap-4">
          <div className="min-h-0 flex-1 overflow-hidden rounded border border-gray-200 bg-white">
            <TaskDetail />
          </div>
          <div className="rounded border border-gray-200 bg-white p-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
              Tasks per status
            </h3>
            <StatusChart />
          </div>
        </aside>
      </div>
    </div>
  );
}
