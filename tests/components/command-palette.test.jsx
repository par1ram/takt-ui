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
    const input = screen.getByRole("combobox", { name: "Найти команду" });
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
  expect(screen.getByRole("listbox", { name: "Палитра команд" })).toBeTruthy();
});

test("a controlled command stays selected until value changes and a new list clears the query", () => {
  const execute = mock();
  const view = render(
    <CommandPalette
      commands={[
        { id: "print", label: "Печать" },
        { id: "find", label: "Найти файл" },
      ]}
      value="print"
      onExecute={execute}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Печать/ }));
  const input = screen.getByRole("combobox", { name: "Найти команду" });
  fireEvent.change(input, { target: { value: "найти" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(execute.mock.calls).toEqual([["Найти файл"]]);
  expect(screen.getByRole("button", { name: /Печать/ })).toBeTruthy();
  view.rerender(
    <CommandPalette
      commands={[{ id: "settings", label: "Настройки" }]}
      onExecute={execute}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Палитра команд/ }));
  const next = screen.getByRole("combobox", { name: "Найти команду" });
  expect(next.value).toBe("");
  expect(screen.getByRole("option").textContent).toContain("Настройки");
  fireEvent.change(next, { target: { value: "" } });
  view.rerender(<CommandPalette commands={[]} onExecute={execute} />);
  expect(screen.getByRole("combobox", { name: "Найти команду" })).toBeTruthy();
  expect(screen.getByText("Ничего не найдено")).toBeTruthy();
});
