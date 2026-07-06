"use client";

import { useNow } from "@/hooks/useNow";
import { useTaskSummary } from "@/hooks/useTaskSummary";
import { formatRelative, typeLabel } from "@/lib/format";
import { useAppSelector } from "@/store/hooks";
import { selectSelectedTask } from "@/store/selectors";
import { SummaryMarkdown } from "@/features/summary/SummaryMarkdown";
import { StatusBadge } from "./StatusBadge";

export function TaskDetail() {
  const task = useAppSelector(selectSelectedTask);
  const now = useNow(1000);
  // Hook is always called; a null id keeps it idle. Switching tasks cancels the
  // previous stream (see useTaskSummary).
  const summary = useTaskSummary(task?.id ?? null);

  if (!task) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-gray-400">
        Select a task to see details.
      </div>
    );
  }

  const priority = typeof task.meta.priority === "string" ? task.meta.priority : null;
  const note = typeof task.meta.note === "string" ? task.meta.note : null;

  return (
    <div className="flex h-full flex-col overflow-auto p-4">
      <div>
        <h2 className="text-lg font-semibold">{task.title}</h2>
        <p className="text-xs text-gray-400">{task.id}</p>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Field label="Type">{typeLabel(task.type)}</Field>
        <Field label="Status">
          <StatusBadge status={task.status} />
        </Field>
        <Field label="Assignee">{task.assignee ? task.assignee.name : "Unassigned"}</Field>
        <Field label="Annotations">{task.annotationCount}</Field>
        <Field label="Updated">{formatRelative(task.updatedAt, now)}</Field>
        {priority && <Field label="Priority">{priority}</Field>}
        {note && <Field label="Note">{note}</Field>}
      </dl>

      <div className="mt-6 border-t border-gray-200 pt-4">
        <div className="mb-2 flex items-center gap-2">
          <h3 className="text-sm font-semibold">AI summary</h3>
          {summary.status === "streaming" && (
            <span className="text-xs text-blue-500">streaming…</span>
          )}
          {summary.status === "done" && <span className="text-xs text-gray-400">done</span>}
        </div>

        {summary.status === "error" && summary.markdown === "" ? (
          <p className="text-sm text-red-600">The summary stream failed. Try reselecting the task.</p>
        ) : (
          <>
            <SummaryMarkdown markdown={summary.markdown} />
            {summary.status === "error" && (
              <p className="mt-2 text-xs text-red-600">Stream interrupted — summary may be incomplete.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-gray-400">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
