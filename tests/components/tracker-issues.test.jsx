import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, renderHook } = await import("@testing-library/react/pure");
import { useTrackerIssues } from "../../components/motion/tracker-issues";

afterEach(cleanup);

const good = {
  id: "A",
  title: "Good",
  status: "backlog",
  priority: "low",
  points: 1,
};

test("a clean controlled list keeps its identity", () => {
  const initial = Object.freeze([
    Object.freeze({
      id: "one",
      title: "Sketch",
      status: "backlog",
      priority: "low",
      points: 1,
    }),
  ]);
  const { result } = renderHook(() => useTrackerIssues({ issues: initial }));
  expect(result.current.rows).toBe(initial);
  expect(result.current.dropped).toEqual([]);
});

test("patches in one turn accumulate and a bad priority is reported", () => {
  const first = {
    id: "one",
    title: "Sketch",
    status: "backlog",
    priority: "low",
    points: 1,
  };
  const second = { ...first, id: "two", title: "Next" };
  const initial = Object.freeze([first, second]);
  const changed = mock();
  const rejected = mock();
  const { result } = renderHook(() =>
    useTrackerIssues({
      issues: initial,
      onIssuesChange: changed,
      onReject: rejected,
    }),
  );
  act(() => result.current.update("one", { priority: "urgent" }));
  expect(changed).not.toHaveBeenCalled();
  expect(rejected).toHaveBeenCalledWith({
    reason: "priority",
    text: "Неизвестный приоритет",
    id: "one",
  });
  act(() => {
    result.current.update("one", { status: "active" });
    result.current.update("two", { priority: "high" });
  });
  const last = changed.mock.calls.at(-1)[0];
  expect(last[0]).toMatchObject({ id: "one", status: "active", priority: "low" });
  expect(last[1]).toMatchObject({ id: "two", priority: "high" });
  expect(last[1]).not.toBe(second);
  expect(result.current.rows).toBe(initial);
});

test("an empty id and a duplicate are dropped with a reason", () => {
  const copy = { ...good, title: "Copy" };
  const blank = { ...good, id: "", title: "Blank" };
  const foreign = { ...good, id: "B", title: "Later", status: "later" };
  const { result } = renderHook(() =>
    useTrackerIssues({ defaultIssues: [good, copy, blank, foreign] }),
  );
  expect(result.current.rows).toEqual([good]);
  expect(result.current.dropped.map((item) => item.reason)).toEqual([
    "duplicate",
    "empty-id",
    "status",
  ]);
  expect(result.current.dropped[2].text).toBe("Неизвестный статус");
});

test("a new default list replaces local edits", () => {
  const first = { ...good, id: "one", title: "Sketch" };
  const second = { ...good, id: "two", title: "Next" };
  const { result, rerender } = renderHook(
    ({ list }) => useTrackerIssues({ defaultIssues: list }),
    { initialProps: { list: [first] } },
  );
  act(() => result.current.update("one", { status: "done" }));
  expect(result.current.rows[0].status).toBe("done");
  rerender({ list: [second] });
  expect(result.current.rows).toEqual([second]);
  expect(result.current.statusLabels.backlog).toBe("Очередь");
  expect(result.current.priorityLabels.high).toBe("Высокий");
});

test("label overrides fall back to the built-in names", () => {
  const { result } = renderHook(() =>
    useTrackerIssues({
      defaultIssues: [],
      statusLabels: { done: "Готово", backlog: "   " },
      priorityLabels: { low: "Низкий" },
    }),
  );
  expect(result.current.statusLabels).toEqual({
    backlog: "Очередь",
    active: "В работе",
    done: "Готово",
  });
  expect(result.current.priorityLabels.low).toBe("Низкий");
  expect(result.current.priorityLabels.medium).toBe("Средний");
});
