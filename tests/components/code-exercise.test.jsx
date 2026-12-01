import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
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
