import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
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
