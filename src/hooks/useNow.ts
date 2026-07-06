"use client";

import { useEffect, useState } from "react";

// A single ticking clock for relative timestamps. Uses a functional update so it
// never goes stale — the opposite of the setTick(tick + 1) bug in TaskTicker.tsx.
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return now;
}
