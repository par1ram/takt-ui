import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { CodeExercise } from "../../components/motion/code-exercise";

afterEach(cleanup);

test("the tutor is a dialog that traps tab and returns focus", () => {
  render(<CodeExercise />);
  const ask = screen.getByRole("button", { name: "Спросить о коде" });
  fireEvent.click(ask);
  const dialog = screen.getByRole("dialog", { name: "Спросить о коде" });
  expect(dialog.getAttribute("aria-modal")).toBe("true");
  const back = screen.getByRole("button", { name: "К редактору" });
  expect(document.activeElement).toBe(back);
  const focusable = [...dialog.querySelectorAll("button, textarea, input, a[href]")].filter(
    (node) => !node.disabled && node.tabIndex >= 0,
  );
  const last = focusable.at(-1);
  last.focus();
  fireEvent.keyDown(dialog, { key: "Tab" });
  expect(document.activeElement).toBe(focusable[0]);
  fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(last);
  fireEvent.keyDown(back, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(ask);
});

test("controlled source waits for value and an empty test list stays focusable", () => {
  const changed = mock();
  const view = render(<CodeExercise value="^UI$" onChange={changed} tests={[]} />);
  const editor = screen.getByRole("textbox", { name: "pattern.regex" });
  expect(editor.value).toBe("^UI$");
  fireEvent.change(editor, { target: { value: "^UI-[0-9]+$" } });
  expect(changed.mock.calls.at(-1)).toEqual(["^UI-[0-9]+$"]);
  expect(editor.value).toBe("^UI$");
  const check = screen.getByRole("button", { name: "Проверить решение" });
  expect(check.getAttribute("aria-disabled")).toBe("true");
  expect(check.disabled).toBe(false);
  expect(screen.getByRole("status").textContent).toContain("Нет пунктов");
  check.focus();
  view.rerender(<CodeExercise value="^UI-[0-9]+$" onChange={changed} tests={[]} />);
  const next = screen.getByRole("textbox", { name: "pattern.regex" });
  expect(next.value).toBe("^UI-[0-9]+$");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Проверить решение" }));
});
