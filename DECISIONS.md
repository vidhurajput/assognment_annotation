# DECISIONS

## Architecture at a glance

Data flows one direction, and every layer is small enough to test on its own:

```
wire (messy)  ──►  normalize.ts  ──►  tasksSlice (entity adapter)  ──►  memoized selectors  ──►  UI
                                          ▲                                    ▲
                        WS feed ──► useTaskFeed ──► event reducers      useNow / useTaskSummary
```

- `src/lib` — pure, framework-free: `types.ts`, `normalize.ts`, `events.ts`, `api.ts`, `cache.ts`, `format.ts`.
- `src/store` — RTK slices (`tasksSlice`, `uiSlice`), `selectors.ts`, typed `hooks.ts`.
- `src/hooks` — `useTaskFeed` (WS), `useTaskSummary` (SSE), `useNow` (clock).
- `src/features` — UI, grouped by concern (tasks, summary, metrics, console).

## Key decisions & tradeoffs

### Thunks + `createEntityAdapter`, not RTK Query
The graded core is the data path: normalize-on-ingest, a real-time merge, and lazy hydration of
tasks the feed mentions but we haven't loaded. That's a lot of *custom* cache mutation. RTK Query
shines when the server is the single source of truth and you mostly read; here I'm continuously
merging a WS stream into the same entities, so I want to own the reducers. `createAsyncThunk` +
`createEntityAdapter` gives me normalized-by-id storage and explicit control over every write, and
it's the layer they said they'd ask me to edit live. RTK Query would have hidden exactly the code
they want to see.

### Normalization: narrow at the boundary, keep the domain clean
`normalize.ts` is the only place that touches raw wire shapes. Everything past it works with the
`Task` type. Two rules drove it: **never throw on one bad record**, and **never silently drop data**.

| Messy input | Decision |
|---|---|
| `status` casing/spelling (`InProgress`, `QA`, `BLOCKED`) | Map case-insensitively to a closed `TaskStatus` enum; unrecognized → `"unknown"` (a real member, never a stray string). |
| `type` sometimes `"video"` (unknown) | Discriminated union on `type`; the `"unknown"` variant keeps the original in `rawType` so nothing is erased, and it's still filterable in the UI. |
| `annotationCount` number *or* string | Coerce with `Number()`; non-finite → `0`. |
| `updatedAt` epoch-ms *or* ISO | Collapse both to epoch-ms; unparseable → `0` (sorts to the bottom rather than crashing). |
| `assignee` `{id,name}` *or* `null` *or* malformed | Only a well-formed `{id,name}` pair survives; anything else → `null` (unassigned). |
| `meta` free-form | Kept as the whole `Record<string, unknown>`; the UI reads `priority`/`note` defensively. |
| No usable `id` | **Dropped** — a task we can't key is worse than one we don't show. `normalizeTasks` returns a `dropped` count and the UI shows "N malformed records skipped." This is the one deliberate data loss. |

`any` appears nowhere. Raw payloads enter as `unknown` and are narrowed with type guards.

### Real-time merge strategy
`useTaskFeed` opens the WS, parses each frame through `parseFeedEvent` (unrecognized frames → `null`,
ignored), and dispatches into three reducers:

- `task.updated` → `updateOne(status, updatedAt)`
- `task.assigned` → `updateOne(assignee)`
- `annotation.created` → increment count + bump `updatedAt`

`updateOne` is a no-op when the id is absent, which is the safe default for events about tasks
outside our loaded window. But the feed deliberately references ids beyond the page (e.g. `t123`), so
for **every** event I also dispatch `ensureTaskLoaded(id)`: a thunk with a `condition` that bails if
the task is already present or a fetch is already in flight, and otherwise `GET`s the full record and
upserts it. So a live update for an unloaded task pulls the real task in rather than being dropped —
"live events visibly merge in," including for tasks past the current page. Reconnects use capped
exponential backoff; unmount closes the socket and cancels any pending reconnect.

Status is normalized on the way in too (`parseFeedEvent` runs the same `normalizeStatus`), so the
WS's raw `"done"`/`"BLOCKED"` casing can't leak an unnormalized value into state.

### Rendering the streamed markdown safely
`useTaskSummary` streams the SSE endpoint via `EventSource`, JSON-parsing each `data:` frame and
**appending** it to state so the summary renders as it builds. `event: done` closes the source
(so it can't auto-reconnect and re-stream); switching tasks or unmounting closes it (cancelling the
old stream); a real `onerror` sets an error state while keeping whatever partial markdown arrived.

The content is untrusted (it literally ships `<script>` and `<img onerror>`). The safe path is in
`SummaryMarkdown.tsx`, and the plugin **order is the security property**:

```
remarkGfm  →  rehypeRaw  →  rehypeSanitize
```

`rehypeRaw` turns the embedded raw HTML into real hast nodes; `rehypeSanitize` then walks that tree
and strips everything off its allow-list — the `<script>` element and the `onerror` attribute are
gone before render. Sanitize **must** run after raw, or it would sanitize a tree that doesn't yet
contain the parsed HTML. On top of that, `react-markdown` builds React elements (no
`dangerouslySetInnerHTML`), so nothing in the summary is ever handed to the browser as executable
HTML/JS. **That component is the single point where untrusted content is neutralized.**

### IndexedDB caching
`cache.ts` uses `localforage` (IndexedDB under the hood, async, so large writes never block the main
thread). I cache the **normalized** task list — not the raw payload — keyed at `tasks:list:v1`, via a
store **listener** on `loadTasksPage.fulfilled` (side effect kept out of reducers). On startup the
console dispatches `hydrateFromCache()` *then* `loadTasksPage(1)`: the cache paints instantly with
`source: "cache"`, `stale: true`, and the UI shows a "Showing cached data — revalidating…" banner;
the network response flips `source` to `"network"` and clears `stale`. Two guards prevent stale-data
bugs: `hydrateFromCache` refuses to overwrite if network data already arrived first, and I store the
normalized shape so a cache hit can never reintroduce data the current normalizer would reject.

## Part 2: Bug hunt (`buggy/TaskTicker.tsx`)

Original preserved as `buggy/TaskTicker.original.tsx`; fixes in `buggy/TaskTicker.tsx`.

1. **Stale-closure clock (A).** `setInterval(() => setTick(tick + 1), …)` with `[]` deps closes over
   `tick = 0` from the first render forever, so it sets `1` once and freezes. Fix: functional update
   `setTick(t => t + 1)` (I also dropped the unused counter binding, since only the re-render matters).
2. **Mutating state + same reference (B).** `setTasks(prev => { prev.push(t); return prev; })` mutates
   the existing array and returns the *same* reference, so React's identity check skips the re-render;
   it also appends duplicates on every reselect. Fix: immutable upsert — filter out the old id and
   return a new array.
3. **Fetch race + no cancellation (B).** Rapid selection changes fire overlapping fetches with no
   cleanup, so a slow earlier response can overwrite a newer one. Fix: `AbortController` aborted in the
   effect cleanup, so only the latest selection's response lands. Also guarded `selectedId === null`
   (old code fetched `/api/tasks/null`) and handled non-OK responses instead of storing a 404 body.
4. **In-place sort during render (C).** `tasks.sort(...)` sorts the state array in place — a mutation
   *and* a render side effect. Fix: `useMemo(() => [...tasks].sort(...), [tasks])`.
5. **Index as key.** `key={i}` breaks reconciliation when the list reorders (which it does, since it's
   sorted by time). Fix: `key={t.id}`.

## What I deliberately didn't do

- No optimistic "assign to me" / virtualization / redux-persist (bonus, core came first). The
  tasks-per-status chart is in as it was cheap and exercises a derived selector.
- Client-side pagination sits *on top of* the loaded set; server pages load via "Load more". I didn't
  build server-driven filtered pagination because filters/sort are meant to feel instant over what's
  loaded, and the mock only paginates, it doesn't filter server-side.
- `annotation.created` for an unloaded task lazy-loads the task but the +1 isn't replayed onto the
  freshly-fetched base count (the server doesn't track annotations). Acceptable and documented.

## What I'd do next with more time

Optimistic assign with rollback; virtualize the list for the full 137+; cache streamed summaries in
IndexedDB so a revisited task shows instantly; persist filter/UI state; a small integration test that
drives a WS event through `useTaskFeed` into a rendered row.

## AI usage

I used an AI assistant to scaffold boilerplate (config, repetitive component shells) and to draft this
document, then reviewed and edited every file by hand. I verified the result independently of the
model: `npm test` (14 tests: normalizer, selectors, filter interaction), `tsc --noEmit` under strict
mode, `next build`, and by exercising the live mock directly — curling the REST pages, watching the
SSE frames arrive (including the XSS payloads), and reading WS events off the socket (including the
`t123`-style out-of-window ids that drive the lazy-load path).
