import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, renderHook, screen, within } =
  await import("@testing-library/react/pure");
import { IssueBoard } from "../../components/motion/issue-board";
import { IssueProperty } from "../../components/motion/issue-property-menu";
import { useTrackerIssues } from "../../components/motion/tracker-issues";

afterEach(cleanup);

const good = {
  id: "A",
  title: "Good",
  status: "backlog",
  priority: "low",
  points: 1,
};

test("clean controlled rows keep their identity and a bad patch is ignored", () => {
  const first = Object.freeze({ ...good, id: "one", title: "Sketch" });
  const second = Object.freeze({ ...first, id: "two" });
  const initial = Object.freeze([first, second]);
  const changed = mock();
  const { result } = renderHook(() =>
    useTrackerIssues({ issues: initial, onIssuesChange: changed }),
  );
  expect(result.current.rows).toBe(initial);
  act(() => result.current.update("one", { status: "nope" }));
  expect(changed).not.toHaveBeenCalled();
  expect(result.current.rows).toBe(initial);
  act(() => result.current.update("one", { status: "done" }));
  const next = changed.mock.calls[0][0];
  expect(next[0]).toEqual({ ...first, status: "done" });
  expect(next[1]).toBe(second);
  expect(result.current.rows).toBe(initial);
});

test("invalid status, priority and duplicate ids are removed before render", () => {
  render(
    <IssueBoard
      defaultIssues={[
        good,
        { ...good, id: "A", title: "Copy", status: "done" },
        { ...good, id: "B", title: "Broken", status: "later" },
        { ...good, id: "C", title: "Rank", priority: "urgent" },
      ]}
    />,
  );
  expect(screen.getByText("Good")).toBeTruthy();
  expect(screen.queryByText("Copy")).toBeNull();
  expect(screen.queryByText("Broken")).toBeNull();
  expect(screen.queryByText("Rank")).toBeNull();
});

test("a new task is created in the selected column rather than the hidden backlog", () => {
  render(<IssueBoard defaultIssues={[]} />);
  fireEvent.click(screen.getByRole("button", { name: "Добавить задачу" }));
  const columns = screen.getByRole("group", { name: "Колонка новой задачи" });
  fireEvent.click(within(columns).getByRole("button", { name: "В работе" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Название задачи" }), {
    target: { value: "Новая" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Создать" }));
  const active = screen.getByRole("region", { name: "В работе" });
  const backlog = screen.getByRole("region", { name: "Очередь" });
  expect(active.textContent).toContain("Новая");
  expect(backlog.textContent).not.toContain("Новая");
  expect(active.className.includes("hidden")).toBe(false);
  expect(backlog.className).toContain("@min-[34rem]:block!");
});

test("a controlled list keeps the draft until the new issue arrives", () => {
  const issues = [];
  const changed = mock();
  const view = render(<IssueBoard issues={issues} onIssuesChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Добавить задачу" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Название задачи" }), {
    target: { value: "Новая" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Создать" }));
  expect(screen.getByRole("textbox", { name: "Название задачи" }).value).toBe(
    "Новая",
  );
  expect(screen.queryByRole("button", { name: /Новая/ })).toBeNull();
  expect(changed).toHaveBeenCalledTimes(1);
  view.rerender(
    <IssueBoard issues={changed.mock.calls[0][0]} onIssuesChange={changed} />,
  );
  expect(screen.queryByRole("textbox", { name: "Название задачи" })).toBeNull();
  expect(screen.getByRole("button", { name: /Новая/ }).textContent).toContain(
    "Новая",
  );
});

test("arrow keys move a card and the lane stays with the owner", () => {
  const changed = mock();
  const issue = { ...good, title: "Good" };
  const view = render(
    <IssueBoard
      issues={[issue]}
      lane="backlog"
      onLaneChange={changed}
      pointsUnit="pt"
    />,
  );
  expect(screen.getByText("1 pt")).toBeTruthy();
  const card = screen.getByRole("button", { name: /Good/ });
  fireEvent.keyDown(card, { key: "ArrowRight" });
  expect(changed.mock.calls).toEqual([["active"]]);
  expect(screen.getByRole("region", { name: "Очередь" }).textContent).toContain(
    "Good",
  );
  view.rerender(
    <IssueBoard
      issues={[{ ...issue, status: "active" }]}
      lane="active"
      onLaneChange={changed}
      pointsUnit="pt"
    />,
  );
  expect(screen.getByRole("region", { name: "В работе" }).textContent).toContain(
    "Good",
  );
  const empty = screen.getByRole("region", { name: "Очередь" });
  expect(empty.textContent).toContain("Пока нет задач");
  expect(empty.tabIndex).toBe(0);
});

test("an unknown field or value does not crash the property control", () => {
  const issue = { ...good, status: "nope" };
  const { rerender } = render(
    <IssueProperty issue={issue} field="status" onChange={() => {}} />,
  );
  expect(screen.getByText("Неизвестный статус")).toBeTruthy();
  rerender(
    <IssueProperty
      issue={{ ...good, priority: "urgent" }}
      field="priority"
      onChange={() => {}}
    />,
  );
  expect(screen.getByText("Неизвестный приоритет")).toBeTruthy();
  rerender(
    <IssueProperty issue={good} field="mystery" onChange={() => {}} />,
  );
  expect(screen.getByText("Неизвестное поле")).toBeTruthy();
});
