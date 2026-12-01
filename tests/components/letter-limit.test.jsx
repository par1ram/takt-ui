import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { LetterLimit } from "../../components/motion/letter-limit";

afterEach(cleanup);

test("defaultValue fills the field and complete graphemes stay inside the limit", () => {
  const change = mock();
  render(<LetterLimit limit={2} defaultValue="я" onChange={change} />);
  const input = screen.getByRole("textbox", { name: "Заметка" });
  expect(input.value).toBe("я");
  fireEvent.change(input, { target: { value: "e\u0301👩‍🎨x" } });
  expect(change.mock.calls).toEqual([["e\u0301👩‍🎨"]]);
  expect(input.value).toBe("e\u0301👩‍🎨");
});

test("a controlled value changes only when the owner adopts it", () => {
  const change = mock();
  const view = render(<LetterLimit value="а" limit={4} onChange={change} />);
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "абв" } });
  expect(change.mock.calls).toEqual([["абв"]]);
  expect(input.value).toBe("а");
  view.rerender(<LetterLimit value="абв" limit={4} onChange={change} />);
  expect(input.value).toBe("абв");
});

test("reaching the limit announces the existing status and keeps the visible label", () => {
  render(<LetterLimit limit={1} />);
  const input = screen.getByRole("textbox", { name: "Заметка" });
  fireEvent.change(input, { target: { value: "аб" } });
  expect(input.value).toBe("а");
  const status = screen.getByRole("status");
  expect(status.textContent).toContain("Лимит достигнут");
  expect(input.getAttribute("aria-describedby")).toBe(status.id);
});
