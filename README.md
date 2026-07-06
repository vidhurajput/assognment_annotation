# Annotation Activity Console

A real-time internal console for annotation tasks. It takes deliberately-messy backend responses
(REST), a live event stream (WebSocket), and an on-demand streamed AI summary (SSE), and turns them
into typed, normalized state and an interactive UI.

Built with Next.js (App Router) + React 18 + TypeScript (strict) + Redux Toolkit + Tailwind, tested
with Jest + React Testing Library.

## Running it

You need **two** processes: the mock server and the app.

```bash
# 1. install
npm install
npm --prefix mock-server install

# 2. start the mock (terminal A) — serves REST/WS/SSE on http://localhost:4000
npm run mock

# 3. start the app (terminal B)
npm run dev            # http://localhost:3000
```

Open http://localhost:3000. Requires Node 18+.

> If you point the app at a different mock host, set `NEXT_PUBLIC_API_BASE` and `NEXT_PUBLIC_WS_URL`.

## Tests

```bash
npm test
```

Covers the normalizer (messy → clean), the selectors (filter/sort/metric, no mutation), and a
component interaction (changing the status filter updates the visible rows).

## What to look at

- `src/lib/normalize.ts` — the boundary that narrows the messy wire data. Decisions are in DECISIONS.md.
- `src/store/tasksSlice.ts` — entity adapter, load thunk, and the real-time event reducers.
- `src/store/selectors.ts` — memoized filtered/sorted/paginated views + the tasks-per-status metric.
- `src/hooks/useTaskFeed.ts` — WS subscription, reconnect, and lazy-loading tasks the feed references.
- `src/hooks/useTaskSummary.ts` + `src/features/summary/SummaryMarkdown.tsx` — streamed markdown,
  rendered incrementally and **sanitized** (see DECISIONS.md for exactly where and why it's safe).
- `src/lib/cache.ts` — IndexedDB caching (cache-then-revalidate, with an honest stale banner).

## Part 2 (bug hunt)

`buggy/TaskTicker.tsx` holds the fixed component; `buggy/TaskTicker.original.tsx` is the original for
diffing. Each fix is explained in DECISIONS.md → "Part 2: Bug hunt".

## Notes

- **Design isn't styled beyond plain Tailwind** — the assignment grades the data path, not visuals.
- The mock returns messy data and untrusted stream content on purpose; handling both is the point.
- Full reasoning, tradeoffs, and what was deliberately skipped live in **DECISIONS.md**.
