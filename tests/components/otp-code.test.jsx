import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { OtpCode } from "../../components/motion/otp-code";

afterEach(cleanup);

test("disabled blocks the field and an error is announced", () => {
  const view = render(<OtpCode disabled error="Неверный код" />);
  const input = screen.getByRole("textbox", { name: "Одноразовый код" });
  expect(input.disabled).toBe(true);
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(input.getAttribute("aria-describedby")).toBe(screen.getByRole("alert").id);
  expect(screen.getByRole("alert").textContent).toBe("Неверный код");
  view.rerender(<OtpCode invalid />);
  expect(screen.getByRole("textbox").getAttribute("aria-invalid")).toBe("true");
  expect(screen.queryByRole("alert")).toBeNull();
});

test("a controlled code stays with the parent, and green waits for verified", () => {
  const changed = mock();
  const view = render(<OtpCode value="12" onChange={changed} />);
  const input = screen.getByRole("textbox", { name: "Одноразовый код" });
  fireEvent.change(input, { target: { value: "1234", selectionStart: 4, selectionEnd: 4 } });
  expect(changed.mock.calls).toEqual([["1234"]]);
  expect(input.value).toBe("12");
  expect(document.querySelector("[data-cell]").className).not.toContain("emerald");
  view.rerender(<OtpCode value="1234" verified />);
  expect(input.value).toBe("1234");
  expect(document.querySelector("[data-cell]").className).toContain("emerald");
});

test("the caret moves from the change event, not only from selection", () => {
  render(<OtpCode length={4} />);
  const input = screen.getByRole("textbox", { name: "Одноразовый код" });
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: "12", selectionStart: 1, selectionEnd: 1 } });
  const cells = document.querySelectorAll("[data-cell]");
  expect(input.value).toBe("12");
  expect(cells[1].getAttribute("data-caret")).toBe("true");
  expect(cells[0].getAttribute("data-caret")).toBe("false");
});

test("a full code with leading zeros completes once, and a new length clears a local code", () => {
  const done = mock();
  const view = render(<OtpCode onComplete={done} />);
  const input = screen.getByRole("textbox", { name: "Одноразовый код" });
  expect(screen.getByText("Одноразовый код")).toBeTruthy();
  fireEvent.change(input, { target: { value: "0123", selectionStart: 4, selectionEnd: 4 } });
  expect(done.mock.calls).toEqual([["0123"]]);
  fireEvent.change(input, { target: { value: "0123", selectionStart: 4, selectionEnd: 4 } });
  expect(done).toHaveBeenCalledTimes(1);
  view.rerender(<OtpCode length={6} onComplete={done} />);
  expect(input.value).toBe("");
  view.rerender(<OtpCode length={0} />);
  const empty = screen.getByRole("textbox", { name: "Одноразовый код" });
  empty.focus();
  expect(document.activeElement).toBe(empty);
  expect(document.querySelectorAll("[data-cell]")).toHaveLength(0);
});
