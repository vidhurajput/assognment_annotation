import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { makeTask, storeWith } from "@/test/helpers";
import { TaskFilters } from "./TaskFilters";
import { TaskTable } from "./TaskTable";

function renderConsole() {
  const store = storeWith([
    makeTask("t1", { title: "Alpha", status: "todo" }),
    makeTask("t2", { title: "Beta", status: "done" }),
    makeTask("t3", { title: "Gamma", status: "done" }),
  ]);
  render(
    <Provider store={store}>
      <TaskFilters />
      <TaskTable />
    </Provider>,
  );
  return store;
}

describe("TaskTable filtering", () => {
  it("shows all tasks initially", () => {
    renderConsole();
    expect(screen.getAllByTestId("task-row")).toHaveLength(3);
  });

  it("narrows the visible rows when the status filter changes", async () => {
    const user = userEvent.setup();
    renderConsole();

    const statusSelect = screen.getByLabelText("Status");
    await user.selectOptions(statusSelect, "done");

    const rows = screen.getAllByTestId("task-row");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("Beta")).toBeInTheDocument();
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument();
  });
});
