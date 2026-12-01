import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const animate = Element.prototype.animate;
Element.prototype.animate = function settledAnimate(...args) {
  const animation = animate.apply(this, args);
  animation.finished?.catch(() => {});
  return animation;
};
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { CyclePlanner } from "../../components/motion/cycle-planner";

afterEach(cleanup);

test("assigning a backlog issue fills the cycle and removing it restores the reserve", () => {
  render(<CyclePlanner />);
  expect(screen.getByRole("status").textContent).toContain("Резерв");
  expect(screen.getByRole("status").textContent).toContain("3 pt");
  fireEvent.click(screen.getByRole("button", { name: /Разбор ошибок/ }));
  expect(screen.getByRole("status").textContent).toBe("План заполнен");
  fireEvent.click(screen.getByRole("button", { name: /Разбор ошибок/ }));
  expect(screen.getByRole("status").textContent).toContain("Резерв");
  expect(screen.getByRole("status").textContent).toContain("3 pt");
});

test("an empty issue list says there is nothing to plan", () => {
  render(<CyclePlanner issues={[]} />);
  expect(screen.getByText("Нет задач для планирования")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain("Резерв");
  const group = screen.getByRole("group", { name: "План цикла" });
  group.focus();
  expect(document.activeElement).toBe(group);
});

test("removing the last issue keeps the group focused and a controlled plan waits for the owner", () => {
  const issues = [
    {
      id: "LAB-1",
      title: "Search",
      status: "active",
      priority: "high",
      points: 5,
      cycleId: "08",
    },
    {
      id: "LAB-2",
      title: "Notes",
      status: "backlog",
      priority: "low",
      points: 5,
    },
    {
      id: "LAB-3",
      title: "Draft",
      status: "backlog",
      priority: "low",
      points: Number.NaN,
    },
  ];
  const changed = mock();
  const view = render(<CyclePlanner issues={issues} onIssuesChange={changed} />);
  expect(screen.getByRole("button", { name: /Draft/ }).textContent).toContain("0 pt");
  const notes = screen.getByRole("button", { name: /Notes/ });
  notes.focus();
  fireEvent.click(notes);
  expect(changed).toHaveBeenCalled();
  expect(notes.getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("status").textContent).toContain("Резерв");
  const next = changed.mock.calls[0][0];
  view.rerender(<CyclePlanner issues={next} onIssuesChange={changed} />);
  expect(screen.getByRole("status").textContent).toContain("Сверх плана");
  view.rerender(<CyclePlanner issues={[]} />);
  const group = screen.getByRole("group", { name: "План цикла" });
  expect(screen.getByText("Нет задач для планирования")).toBeTruthy();
  expect(document.activeElement).toBe(group);
});
