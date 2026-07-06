import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import { saveTasks } from "@/lib/cache";
import { loadTasksPage, tasksReducer } from "./tasksSlice";
import { uiReducer } from "./uiSlice";

// After every successful page load, persist the full accumulated list to IndexedDB.
// Doing it in a listener (not a reducer) keeps the side effect out of state logic,
// and the write is async so it never blocks the paint.
const listenerMiddleware = createListenerMiddleware();
listenerMiddleware.startListening({
  actionCreator: loadTasksPage.fulfilled,
  effect: async (_action, api) => {
    const state = api.getState() as RootState;
    const tasks = Object.values(state.tasks.entities).filter(
      (t): t is NonNullable<typeof t> => Boolean(t),
    );
    await saveTasks(tasks, state.tasks.total, state.tasks.lastFetchedAt ?? Date.now());
  },
});

export const makeStore = () =>
  configureStore({
    reducer: {
      tasks: tasksReducer,
      ui: uiReducer,
    },
    middleware: (getDefault) => getDefault().prepend(listenerMiddleware.middleware),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
