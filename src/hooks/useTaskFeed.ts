"use client";

import { useEffect, useRef, useState } from "react";
import { WS_URL } from "@/lib/config";
import { parseFeedEvent } from "@/lib/events";
import { useAppDispatch } from "@/store/hooks";
import {
  annotationCreated,
  ensureTaskLoaded,
  taskAssigned,
  taskUpdated,
} from "@/store/tasksSlice";

export type FeedStatus = "connecting" | "open" | "closed";

// Subscribes to the live WS feed and merges events into the store. Reconnects with
// a capped backoff. For every event we also fire ensureTaskLoaded(id): if the task
// is already loaded that thunk bails, and if it isn't (the feed references ids past
// our page) it pulls the real record in so live updates surface unloaded tasks.
export function useTaskFeed(): FeedStatus {
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState<FeedStatus>("connecting");

  // Refs survive re-renders without re-triggering the effect.
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attemptsRef = useRef(0);
  const closedByUsRef = useRef(false);

  useEffect(() => {
    closedByUsRef.current = false;

    const connect = () => {
      setStatus("connecting");
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        attemptsRef.current = 0;
        setStatus("open");
      };

      ws.onmessage = (e) => {
        let raw: unknown;
        try {
          raw = JSON.parse(e.data as string);
        } catch {
          return; // ignore frames that aren't JSON
        }
        const event = parseFeedEvent(raw);
        if (!event) return;

        switch (event.kind) {
          case "task.updated":
            dispatch(taskUpdated({ id: event.id, status: event.status, updatedAt: event.updatedAt }));
            dispatch(ensureTaskLoaded(event.id));
            break;
          case "task.assigned":
            dispatch(taskAssigned({ id: event.id, assignee: event.assignee }));
            dispatch(ensureTaskLoaded(event.id));
            break;
          case "annotation.created":
            dispatch(annotationCreated({ taskId: event.taskId, at: event.at }));
            dispatch(ensureTaskLoaded(event.taskId));
            break;
        }
      };

      ws.onclose = () => {
        setStatus("closed");
        if (closedByUsRef.current) return;
        // Exponential backoff capped at 10s so a down server doesn't hammer.
        attemptsRef.current += 1;
        const delay = Math.min(10000, 500 * 2 ** (attemptsRef.current - 1));
        reconnectRef.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        // onclose fires next and drives the reconnect; just close the socket.
        ws.close();
      };
    };

    connect();

    return () => {
      closedByUsRef.current = true;
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      wsRef.current?.close();
    };
  }, [dispatch]);

  return status;
}
