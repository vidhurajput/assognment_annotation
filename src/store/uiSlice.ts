import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { TaskStatus, TaskType } from "@/lib/types";

// View state — what the user is filtering/sorting/looking at. Kept separate from
// the tasks slice so the data layer stays about data and this stays about the UI.

export type TypeFilter = TaskType | "all";
export type StatusFilter = TaskStatus | "all";
export type SortKey = "updatedAt" | "annotationCount" | "title";
export type SortDir = "asc" | "desc";

export interface UiState {
  typeFilter: TypeFilter;
  statusFilter: StatusFilter;
  search: string;
  sortKey: SortKey;
  sortDir: SortDir;
  page: number;
  pageSize: number;
  selectedId: string | null;
}

const initialState: UiState = {
  typeFilter: "all",
  statusFilter: "all",
  search: "",
  sortKey: "updatedAt",
  sortDir: "desc",
  page: 1,
  pageSize: 15,
  selectedId: null,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    // Any narrowing of the visible set resets to page 1, otherwise you can land on
    // a page that no longer exists after filtering.
    setTypeFilter(state, action: PayloadAction<TypeFilter>) {
      state.typeFilter = action.payload;
      state.page = 1;
    },
    setStatusFilter(state, action: PayloadAction<StatusFilter>) {
      state.statusFilter = action.payload;
      state.page = 1;
    },
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
      state.page = 1;
    },
    setSort(state, action: PayloadAction<{ key: SortKey; dir: SortDir }>) {
      state.sortKey = action.payload.key;
      state.sortDir = action.payload.dir;
    },
    setPage(state, action: PayloadAction<number>) {
      state.page = action.payload;
    },
    selectTask(state, action: PayloadAction<string | null>) {
      state.selectedId = action.payload;
    },
  },
});

export const { setTypeFilter, setStatusFilter, setSearch, setSort, setPage, selectTask } =
  uiSlice.actions;
export const uiReducer = uiSlice.reducer;
