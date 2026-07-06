import { statusLabel } from "@/lib/format";
import type { TaskStatus } from "@/lib/types";

const STYLES: Record<TaskStatus, string> = {
  todo: "bg-gray-100 text-gray-700",
  in_progress: "bg-blue-100 text-blue-700",
  qa: "bg-purple-100 text-purple-700",
  blocked: "bg-red-100 text-red-700",
  done: "bg-green-100 text-green-700",
  unknown: "bg-amber-100 text-amber-800",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}>
      {statusLabel(status)}
    </span>
  );
}
