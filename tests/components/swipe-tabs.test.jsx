import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { SwipeTabs } from "../../components/motion/swipe-tabs";

afterEach(cleanup);

test("an unknown value does not select the first tab", () => {
  render(<SwipeTabs value="missing" />);
  const tabs = screen.getAllByRole("tab");
  expect(tabs.length).toBeGreaterThan(1);
  for (const tab of tabs) expect(tab.getAttribute("aria-selected")).toBe("false");
  expect(document.body.innerHTML.includes("duration-350")).toBe(false);
  expect(document.body.innerHTML.includes("duration-[350ms]")).toBe(true);
});

test("an empty tab list stays focusable and a new list starts at the first tab", () => {
  const items = [
    { id: "one", title: "One", content: "First" },
    { id: "two", title: "Two", content: "Second" },
  ];
  const view = render(<SwipeTabs items={items} />);
  fireEvent.click(screen.getByRole("tab", { name: "Two" }));
  screen.getByRole("tab", { name: "Two" }).focus();
  view.rerender(<SwipeTabs items={[]} />);
  const empty = screen.getByRole("status");
  expect(empty.textContent).toBe("Вариантов нет");
  expect(empty.tabIndex).toBe(0);
  expect(document.activeElement).toBe(empty);
  view.rerender(
    <SwipeTabs
      items={[
        { id: "three", title: "Three", content: "Third" },
        { id: "four", title: "Four", content: "Fourth" },
      ]}
    />,
  );
  expect(screen.getByRole("tab", { name: "Three" }).getAttribute("aria-selected")).toBe("true");
});

test("value restores a tab and waits for the owner", () => {
  const changed = mock();
  const view = render(<SwipeTabs value="activity" onChange={changed} />);
  expect(screen.getByRole("tab", { name: "События" }).getAttribute("aria-selected")).toBe("true");
  fireEvent.click(screen.getByRole("tab", { name: "Команда" }));
  expect(changed.mock.calls).toEqual([["team"]]);
  expect(screen.getByRole("tab", { name: "События" }).getAttribute("aria-selected")).toBe("true");
  view.rerender(<SwipeTabs value="team" onChange={changed} />);
  expect(screen.getByRole("tab", { name: "Команда" }).getAttribute("aria-selected")).toBe("true");
});
