import { makeTask, storeWith } from "@/test/helpers";
import {
  selectSortedTasks,
  selectTasksPerStatus,
  selectVisibleTasks,
} from "./selectors";
import { setStatusFilter, setTypeFilter } from "./uiSlice";

const TASKS = [
  makeTask("t1", { type: "image", status: "todo", updatedAt: 100 }),
  makeTask("t2", { type: "audio", status: "done", updatedAt: 300 }),
  makeTask("t3", { type: "image", status: "done", updatedAt: 200 }),
];

describe("selectFilteredTasks / selectSortedTasks", () => {
  it("filters by status and type together", () => {
    const store = storeWith(TASKS);
    store.dispatch(setStatusFilter("done"));
    store.dispatch(setTypeFilter("image"));
    const rows = selectVisibleTasks(store.getState());
    expect(rows.map((t) => t.id)).toEqual(["t3"]);
  });

  it("sorts by updatedAt descending by default (newest first)", () => {
    const store = storeWith(TASKS);
    const rows = selectSortedTasks(store.getState());
    expect(rows.map((t) => t.id)).toEqual(["t2", "t3", "t1"]);
  });

  it("does not mutate the underlying task order when sorting", () => {
    const store = storeWith(TASKS);
    selectSortedTasks(store.getState());
    // Adapter keeps insertion order; a mutating sort would have reordered it.
    const rawIds = store.getState().tasks.ids;
    expect(rawIds).toEqual(["t1", "t2", "t3"]);
  });
});

describe("selectTasksPerStatus", () => {
  it("counts tasks per canonical status", () => {
    const store = storeWith(TASKS);
    const counts = selectTasksPerStatus(store.getState());
    expect(counts.done).toBe(2);
    expect(counts.todo).toBe(1);
    expect(counts.blocked).toBe(0);
  });
});
