import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { TabPill } from "../../components/motion/tab-pill";

afterEach(cleanup);

test("a saved tab index comes back through value and waits for the owner", () => {
  const changed = mock();
  const view = render(<TabPill value={1} onChange={changed} />);
  expect(screen.getByRole("tab", { name: "Файлы" }).getAttribute("aria-selected")).toBe("true");
  fireEvent.click(screen.getByRole("tab", { name: "Команда" }));
  expect(changed.mock.calls).toEqual([[2]]);
  expect(screen.getByRole("tab", { name: "Файлы" }).getAttribute("aria-selected")).toBe("true");
  view.rerender(<TabPill value={2} onChange={changed} />);
  expect(screen.getByRole("tab", { name: "Команда" }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByRole("tabpanel").textContent).toContain("Участники проекта");
});

test("defaultValue selects a tab, and no options stay focusable", () => {
  const view = render(<TabPill defaultValue={2} />);
  expect(screen.getByRole("tab", { name: "Команда" }).getAttribute("aria-selected")).toBe("true");
  const pill = document.querySelector('[role="tablist"] [aria-hidden="true"]');
  expect(pill.className).toContain("transition-transform");
  expect(pill.className).not.toContain("layout");
  screen.getByRole("tab", { name: "Команда" }).focus();
  view.rerender(<TabPill options={[]} />);
  const empty = screen.getByRole("status");
  expect(empty.textContent).toBe("Вариантов нет");
  expect(empty.tabIndex).toBe(0);
  expect(screen.queryByRole("tab")).toBeNull();
  expect(document.activeElement).toBe(empty);
});

test("arrows follow the visible tab, and a new list resets an uncontrolled index", () => {
  const view = render(<TabPill options={["One", "Two", "Three"]} panels={["A", "B", "C"]} />);
  const first = screen.getByRole("tab", { name: "One" });
  first.focus();
  fireEvent.keyDown(first, { key: "ArrowRight" });
  const second = screen.getByRole("tab", { name: "Two" });
  expect(second.getAttribute("aria-selected")).toBe("true");
  expect(document.activeElement).toBe(second);
  expect(screen.getByRole("tabpanel").textContent).toContain("B");
  view.rerender(<TabPill options={["Alpha", "Beta"]} panels={["X", "Y"]} />);
  expect(screen.getByRole("tab", { name: "Alpha" }).getAttribute("aria-selected")).toBe("true");
  expect(screen.getByRole("tabpanel").textContent).toContain("X");
});
