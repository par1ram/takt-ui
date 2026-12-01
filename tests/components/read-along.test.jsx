import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { ReadAlong } from "../../components/motion/read-along";

afterEach(cleanup);

test("marks the current word, styles read words differently, and resets when the text changes", () => {
  const view = render(<ReadAlong text="один два три" />);
  const current = screen.getByRole("button", { current: true });
  expect(current.textContent).toBe("один");
  expect(current.className).toContain("font-semibold");
  fireEvent.click(screen.getByRole("button", { name: "Выделить следующее слово" }));
  const read = screen.getByRole("button", { name: "Читать со слова «один»" });
  expect(read.getAttribute("aria-current")).toBeNull();
  expect(read.className).toContain("text-foreground/45");
  expect(read.className).not.toContain("font-semibold");
  expect(screen.getByRole("button", { current: true }).textContent).toBe("два");
  expect(screen.getByRole("status").textContent).toContain("2 / 3");
  view.rerender(<ReadAlong text="четыре пять" />);
  expect(screen.getByRole("button", { current: true }).textContent).toBe("четыре");
  expect(screen.getByRole("status").textContent).toContain("1 / 2");
});

test("a controlled word stays until the parent moves, and empty text announces itself", () => {
  const changed = mock();
  const view = render(<ReadAlong text="один два" index={0} onIndexChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Выделить следующее слово" }));
  expect(changed.mock.calls).toEqual([[1]]);
  expect(screen.getByRole("button", { current: true }).textContent).toBe("один");
  view.rerender(<ReadAlong text="один два" index={1} onIndexChange={changed} />);
  expect(screen.getByRole("button", { current: true }).textContent).toBe("два");
  view.rerender(<ReadAlong text=" " />);
  expect(screen.getByText("Текста нет")).toBeTruthy();
});
