import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { CommandPalette } from "../../components/motion/command-palette";

afterEach(cleanup);

test("palette exposes a listbox, keeps duplicate labels, and scrolls the active option", () => {
  const execute = mock();
  const scrolled = [];
  const original = HTMLElement.prototype.scrollIntoView;
  HTMLElement.prototype.scrollIntoView = function scroll() {
    scrolled.push(this);
  };
  try {
    render(
      <CommandPalette
        commands={[
          { id: "print", label: "Печать" },
          { id: "find", label: "Найти файл" },
          "Печать",
        ]}
        onExecute={execute}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Палитра команд/ }));
    const dialog = screen.getByRole("dialog", { name: "Палитра команд" });
    const input = screen.getByRole("combobox", { name: "Поиск команд" });
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(3);
    expect(new Set(options.map((option) => option.id)).size).toBe(3);
    expect(dialog.querySelector('[role="listbox"]')).toBeTruthy();
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0].id);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    const active = screen.getByRole("option", { selected: true });
    expect(input.getAttribute("aria-activedescendant")).toBe(active.id);
    expect(active.textContent).toContain("Найти файл");
    expect(scrolled.at(-1)).toBe(active);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(execute.mock.calls).toEqual([["Найти файл"]]);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Найти файл/ }));
    expect(screen.getAllByRole("option")[0].id).toContain("find");
  } finally {
    HTMLElement.prototype.scrollIntoView = original;
  }
});

test("an empty palette query is announced without an active option", () => {
  render(<CommandPalette commands={["Найти файл"]} />);
  fireEvent.click(screen.getByRole("button", { name: /Палитра команд/ }));
  const input = screen.getByRole("combobox");
  fireEvent.change(input, { target: { value: "xxxxx" } });
  expect(screen.getByText("Ничего не найдено")).toBeTruthy();
  expect(screen.queryByRole("option")).toBeNull();
  expect(input.getAttribute("aria-activedescendant")).toBeNull();
});
