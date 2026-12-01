import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { Toolbar } from "../../components/motion/toolbar";

afterEach(cleanup);

test("pressed styles use the visible Russian names and wait for value", () => {
  const changed = mock();
  const view = render(<Toolbar text="Форма" value={[]} onChange={changed} />);
  const bold = screen.getByRole("button", { name: "Полужирный" });
  const italic = screen.getByRole("button", { name: "Курсив" });
  expect(bold.getAttribute("aria-label")).toBeNull();
  expect(italic.getAttribute("aria-label")).toBeNull();
  fireEvent.click(bold);
  expect(changed.mock.calls).toEqual([[["bold"]]]);
  expect(bold.getAttribute("aria-pressed")).toBe("false");
  view.rerender(
    <Toolbar text="Форма" value={["bold", "italic"]} onChange={changed} />,
  );
  expect(bold.getAttribute("aria-pressed")).toBe("true");
  expect(italic.getAttribute("aria-pressed")).toBe("true");
  const sample = screen.getByText("Форма");
  expect(sample.style.fontWeight).toBe("750");
  expect(sample.style.fontStyle).toBe("italic");
});

test("a local toolbar toggles each style immediately", () => {
  render(<Toolbar />);
  const underline = screen.getByRole("button", { name: "Подчёркивание" });
  fireEvent.click(underline);
  expect(underline.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(underline);
  expect(underline.getAttribute("aria-pressed")).toBe("false");
});
