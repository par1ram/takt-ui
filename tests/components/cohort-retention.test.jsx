import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { CohortRetention } from "../../components/motion/cohort-retention";

afterEach(cleanup);

const cohorts = [
  { id: "a", label: "01 апр", size: 100, retained: [100, 80, 50] },
  { id: "b", label: "08 апр", size: 100, retained: [100, 70, null] },
];

test("arrow keys move through observed cells and tab stops on the current cell only", () => {
  const select = mock();
  render(<CohortRetention cohorts={cohorts} onSelect={select} />);
  const buttons = screen.getAllByRole("button");
  expect(buttons.filter((button) => button.tabIndex === 0)).toHaveLength(1);
  const current = screen.getByRole("button", { pressed: true });
  expect(current.getAttribute("aria-label")).toContain("Неделя 2");
  fireEvent.keyDown(current, { key: "ArrowLeft" });
  const next = screen.getByRole("button", { pressed: true });
  expect(next.getAttribute("aria-label")).toContain("Неделя 1");
  expect(document.activeElement).toBe(next);
  expect(select.mock.calls).toEqual([["a", 1]]);
  fireEvent.keyDown(next, { key: "ArrowDown" });
  expect(screen.getByRole("button", { pressed: true }).getAttribute("aria-label")).toContain("08 апр");
  expect(screen.getAllByRole("button").filter((button) => button.tabIndex === 0)).toHaveLength(1);
  expect(screen.queryByRole("button", { name: "Нет наблюдения" })).toBeNull();
  for (const button of screen.getAllByRole("button")) {
    expect(button.style.left).toBe("");
    expect(button.style.width).toBe("");
  }
  expect(document.querySelector("[style*='layout']")).toBeNull();
});

test("controlled selection stays until value changes", () => {
  const select = mock();
  const view = render(
    <CohortRetention
      cohorts={cohorts}
      value={{ id: "a", period: 0 }}
      onSelect={select}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /01 апр, Неделя 1/ }));
  expect(select.mock.calls).toEqual([["a", 1]]);
  expect(screen.getByRole("button", { pressed: true }).getAttribute("aria-label")).toContain("Неделя 0");
  view.rerender(
    <CohortRetention
      cohorts={cohorts}
      value={{ id: "b", period: 1 }}
      onSelect={select}
    />,
  );
  expect(screen.getByRole("button", { pressed: true }).getAttribute("aria-label")).toContain("08 апр");
});

test("an empty cohort grid stays focusable with the existing status", () => {
  const view = render(<CohortRetention cohorts={cohorts} />);
  screen.getByRole("button", { pressed: true }).focus();
  view.rerender(<CohortRetention cohorts={[]} />);
  const status = screen.getByText("Нет наблюдений");
  const grid = screen.getByRole("grid", { name: "Удержание по когортам" });
  expect(status.getAttribute("role")).toBe("status");
  expect(grid.tabIndex).toBe(0);
  expect(document.activeElement).toBe(grid);
  expect(document.querySelector("[aria-label='Нет наблюдения']")).toBeNull();
});
