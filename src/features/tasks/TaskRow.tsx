"use client";

import { formatRelative, typeLabel } from "@/lib/format";
import type { Task } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

interface Props {
  task: Task;
  now: number;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function TaskRow({ task, now, selected, onSelect }: Props) {
  return (
    <tr
      onClick={() => onSelect(task.id)}
      className={`cursor-pointer border-b border-gray-100 hover:bg-gray-50 ${
        selected ? "bg-blue-50" : ""
      }`}
      data-testid="task-row"
    >
      <td className="px-3 py-2">
        <div className="font-medium">{task.title}</div>
        <div className="text-xs text-gray-400">{task.id}</div>
      </td>
      <td className="px-3 py-2 text-sm text-gray-600">{typeLabel(task.type)}</td>
      <td className="px-3 py-2">
        <StatusBadge status={task.status} />
      </td>
      <td className="px-3 py-2 text-sm text-gray-600">
        {task.assignee ? task.assignee.name : <span className="text-gray-400">Unassigned</span>}
      </td>
      <td className="px-3 py-2 text-right text-sm tabular-nums text-gray-600">
        {task.annotationCount}
      </td>
      <td className="px-3 py-2 text-right text-sm tabular-nums text-gray-500">
        {formatRelative(task.updatedAt, now)}
      </td>
    </tr>
  );
}
