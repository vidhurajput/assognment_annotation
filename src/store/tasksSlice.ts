import {
  createAsyncThunk,
  createEntityAdapter,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { fetchTaskById, fetchTasksPage } from "@/lib/api";
import { loadCachedTasks } from "@/lib/cache";
import type { Assignee, Task, TaskStatus } from "@/lib/types";
import type { RootState } from "./index";

// Entity adapter keeps tasks normalized by id. We don't give it a sortComparer —
// sorting is a view concern and lives in memoized selectors, so the store holds
// one canonical copy and the UI decides order.
const adapter = createEntityAdapter<Task>();

type LoadStatus = "idle" | "loading" | "succeeded" | "failed";
type DataSource = "network" | "cache" | "none";

interface TasksExtraState {
  status: LoadStatus;
  error: string | null;
  total: number;
  highestPageLoaded: number;
  source: DataSource;
  // True while we're showing cached data that hasn't been revalidated yet.
  stale: boolean;
  lastFetchedAt: number | null;
  dropped: number;
  // Ids the live feed referenced but we hadn't loaded — in-flight lazy fetches.
  hydratingIds: string[];
}

const initialExtra: TasksExtraState = {
  status: "idle",
  error: null,
  total: 0,
  highestPageLoaded: 0,
  source: "none",
  stale: false,
  lastFetchedAt: null,
  dropped: 0,
  hydratingIds: [],
};

// --- Thunks ---------------------------------------------------------------

export const loadTasksPage = createAsyncThunk(
  "tasks/loadPage",
  async (page: number, { signal }) => {
    return fetchTasksPage(page, 20, signal);
  },
);

// Read the cached list once on startup so the UI paints immediately. Marked
// `stale` until loadTasksPage revalidates against the server.
export const hydrateFromCache = createAsyncThunk("tasks/hydrateFromCache", async () => {
  return loadCachedTasks();
});

// Lazily pull in a task the live feed mentions but we haven't loaded (events can
// reference ids beyond the current page). `condition` dedupes: skip if we already
// have it or a fetch is already in flight.
export const ensureTaskLoaded = createAsyncThunk(
  "tasks/ensureLoaded",
  async (id: string, { signal }) => {
    return fetchTaskById(id, signal);
  },
  {
    condition: (id, { getState }) => {
      const s = (getState() as RootState).tasks;
      return !s.entities[id] && !s.hydratingIds.includes(id);
    },
  },
);

// --- Slice ----------------------------------------------------------------

const tasksSlice = createSlice({
  name: "tasks",
  initialState: adapter.getInitialState(initialExtra),
  reducers: {
    // Live-feed reducers. updateOne is a no-op when the id is absent, which is the
    // graceful path for events about tasks outside our loaded set; the hook pairs
    // these with ensureTaskLoaded to pull the real record in.
    taskUpdated(
      state,
      action: PayloadAction<{ id: string; status: TaskStatus; updatedAt: number }>,
    ) {
      const { id, status, updatedAt } = action.payload;
      adapter.updateOne(state, { id, changes: { status, updatedAt } });
    },
    taskAssigned(
      state,
      action: PayloadAction<{ id: string; assignee: Assignee | null }>,
    ) {
      const { id, assignee } = action.payload;
      adapter.updateOne(state, { id, changes: { assignee } });
    },
    annotationCreated(state, action: PayloadAction<{ taskId: string; at: number }>) {
      const task = state.entities[action.payload.taskId];
      if (!task) return;
      task.annotationCount += 1;
      if (action.payload.at) task.updatedAt = action.payload.at;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadTasksPage.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loadTasksPage.fulfilled, (state, action) => {
        const { tasks, total, page, dropped } = action.payload;
        adapter.upsertMany(state, tasks);
        state.total = total;
        state.highestPageLoaded = Math.max(state.highestPageLoaded, page);
        state.dropped += dropped;
        state.status = "succeeded";
        state.source = "network";
        state.stale = false;
        state.lastFetchedAt = Date.now();
      })
      .addCase(loadTasksPage.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.error.message ?? "Failed to load tasks";
      })
      .addCase(hydrateFromCache.fulfilled, (state, action) => {
        const cached = action.payload;
        // Don't clobber fresh network data if it beat the cache read back.
        if (!cached || state.source === "network") return;
        adapter.setAll(state, cached.tasks);
        state.total = cached.total;
        state.source = "cache";
        state.stale = true;
        state.lastFetchedAt = cached.savedAt;
      })
      .addCase(ensureTaskLoaded.pending, (state, action) => {
        state.hydratingIds.push(action.meta.arg);
      })
      .addCase(ensureTaskLoaded.fulfilled, (state, action) => {
        state.hydratingIds = state.hydratingIds.filter((id) => id !== action.meta.arg);
        if (action.payload) adapter.upsertOne(state, action.payload);
      })
      .addCase(ensureTaskLoaded.rejected, (state, action) => {
        state.hydratingIds = state.hydratingIds.filter((id) => id !== action.meta.arg);
      });
  },
});

export const { taskUpdated, taskAssigned, annotationCreated } = tasksSlice.actions;
export const tasksReducer = tasksSlice.reducer;

// Adapter selectors, re-exported for use in selectors.ts.
export const tasksAdapterSelectors = adapter.getSelectors<RootState>((s) => s.tasks);
