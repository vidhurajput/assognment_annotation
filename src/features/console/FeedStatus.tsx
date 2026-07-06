"use client";

import type { FeedStatus as Status } from "@/hooks/useTaskFeed";

const DOT: Record<Status, string> = {
  open: "bg-green-500",
  connecting: "bg-amber-500",
  closed: "bg-red-500",
};

const LABEL: Record<Status, string> = {
  open: "Live",
  connecting: "Connecting…",
  closed: "Disconnected",
};

export function FeedStatus({ status }: { status: Status }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
      <span className={`h-2 w-2 rounded-full ${DOT[status]}`} />
      {LABEL[status]}
    </span>
  );
}
