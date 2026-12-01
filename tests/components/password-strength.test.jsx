import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { PasswordStrength } from "../../components/motion/password-strength";

afterEach(cleanup);

test("value stays with the owner and the score leaves with the password", () => {
  const change = mock();
  const view = render(<PasswordStrength value="A" onChange={change} />);
  const input = screen.getByLabelText("Пароль");
  expect(input.value).toBe("A");
  fireEvent.change(input, { target: { value: "Abcdef1!" } });
  expect(change.mock.calls).toEqual([["Abcdef1!", 4]]);
  expect(input.value).toBe("A");
  const hint = document.getElementById(input.getAttribute("aria-describedby"));
  expect(hint.textContent).toContain("8 символов");
  expect(hint.textContent).toContain("Цифра");
  expect(hint.textContent).not.toContain("Заглавная буква");
  view.rerender(<PasswordStrength value="Abcdef1!" onChange={change} />);
  expect(screen.getByLabelText("Пароль").value).toBe("Abcdef1!");
  expect(screen.getByText("Все критерии выполнены")).toBeTruthy();
});

test("without value the field keeps what was typed", () => {
  render(<PasswordStrength defaultValue="" />);
  const input = screen.getByLabelText("Пароль");
  fireEvent.change(input, { target: { value: "a1" } });
  expect(input.value).toBe("a1");
});
