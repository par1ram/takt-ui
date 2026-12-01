import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { Heart, House } from "lucide-react";
import { SpringDock } from "../../components/motion/spring-dock";

afterEach(cleanup);

const items = [
  { id: "home", label: "Главная", icon: House },
  { id: "saved", label: "Избранное", icon: Heart },
];

test("the dock keeps a group name, moves with arrows and does not animate width auto", () => {
  const change = mock();
  render(
    <SpringDock label="Разделы" items={items} defaultValue="saved" onChange={change} />,
  );
  expect(screen.getByRole("group", { name: "Разделы" })).toBeTruthy();
  const saved = screen.getByRole("button", { name: "Избранное" });
  expect(saved.getAttribute("aria-pressed")).toBe("true");
  expect(saved.innerHTML).not.toContain("width: auto");
  expect(saved.innerHTML).not.toContain("width:auto");
  expect(saved.innerHTML).not.toContain("grid-template-columns");
  const pill = document.querySelector("[data-indicator]");
  expect(pill.className).toContain("transition-transform");
  expect(pill.style.transform).toContain("translate");
  saved.focus();
  fireEvent.keyDown(saved, { key: "ArrowLeft" });
  expect(screen.getByRole("button", { name: "Главная" }).getAttribute("aria-pressed")).toBe("true");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Главная" }));
  expect(change.mock.calls).toEqual([[0]]);
});

test("a controlled dock waits for value", () => {
  const change = mock();
  const view = render(<SpringDock items={items} value="home" onChange={change} />);
  fireEvent.click(screen.getByRole("button", { name: "Избранное" }));
  expect(change.mock.calls).toEqual([[1]]);
  expect(screen.getByRole("button", { name: "Главная" }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(<SpringDock items={items} value="saved" onChange={change} />);
  expect(screen.getByRole("button", { name: "Избранное" }).getAttribute("aria-pressed")).toBe("true");
});

test("an empty dock stays focusable and a missing id resets the choice", () => {
  const view = render(
    <SpringDock label="Разделы" items={items} defaultValue="saved" />,
  );
  screen.getByRole("button", { name: "Избранное" }).focus();
  view.rerender(<SpringDock label="Разделы" items={[]} />);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Вариантов нет");
  expect(document.activeElement).toBe(status);
  view.rerender(<SpringDock label="Разделы" items={items} />);
  expect(screen.getByRole("button", { name: "Главная" }).getAttribute("aria-pressed")).toBe("true");
});
