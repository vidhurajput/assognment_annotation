"use client";

import { useEffect, useState } from "react";
import { API_BASE } from "@/lib/config";

export type SummaryStatus = "idle" | "streaming" | "done" | "error";

export interface SummaryState {
  markdown: string;
  status: SummaryStatus;
}

// Streams the markdown summary for a task over SSE and accumulates it as it arrives,
// so the UI renders it building up chunk by chunk. Switching tasks (taskId change)
// or unmounting closes the EventSource, which cancels the in-flight stream.
export function useTaskSummary(taskId: string | null): SummaryState {
  const [state, setState] = useState<SummaryState>({ markdown: "", status: "idle" });

  useEffect(() => {
    if (!taskId) {
      setState({ markdown: "", status: "idle" });
      return;
    }

    setState({ markdown: "", status: "streaming" });
    const es = new EventSource(`${API_BASE}/api/tasks/${encodeURIComponent(taskId)}/summary`);

    // Each default-event frame carries one JSON-encoded markdown chunk.
    es.onmessage = (e) => {
      try {
        const chunk = JSON.parse(e.data) as string;
        setState((prev) => ({ markdown: prev.markdown + chunk, status: "streaming" }));
      } catch {
        // Skip a frame we can't decode rather than aborting the whole stream.
      }
    };

    // Server signals completion with `event: done`. Close here so EventSource
    // doesn't auto-reconnect and re-stream the summary.
    es.addEventListener("done", () => {
      setState((prev) => ({ ...prev, status: "done" }));
      es.close();
    });

    es.onerror = () => {
      // We close on `done` ourselves, so reaching onerror means a genuine failure
      // (server down, connection dropped mid-stream). Close to stop auto-reconnect.
      setState((prev) =>
        prev.status === "done" ? prev : { ...prev, status: "error" },
      );
      es.close();
    };

    return () => es.close();
  }, [taskId]);

  return state;
}
