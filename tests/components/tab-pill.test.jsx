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

test("defaultValue selects a tab, and no options render nothing", () => {
  const view = render(<TabPill defaultValue={2} />);
  expect(screen.getByRole("tab", { name: "Команда" }).getAttribute("aria-selected")).toBe("true");
  view.rerender(<TabPill options={[]} />);
  expect(screen.queryByRole("tab")).toBeNull();
});
