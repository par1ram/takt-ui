import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { ThinkingText } from "../../components/motion/thinking-text";

afterEach(cleanup);

test("active keeps the indicator visible for the whole operation", () => {
  const changed = mock();
  const view = render(
    <ThinkingText label="Загружаем контекст" active onActiveChange={changed} />,
  );
  const button = screen.getByRole("button", { name: "Загружаем контекст" });
  expect(button.getAttribute("aria-pressed")).toBe("true");
  expect(button.textContent).toContain("Загружаем контекст");
  expect(screen.queryByText("Начать обработку")).toBeNull();
  fireEvent.click(button);
  expect(changed.mock.calls).toEqual([[false]]);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  view.rerender(
    <ThinkingText
      label="Загружаем контекст"
      active={false}
      onActiveChange={changed}
    />,
  );
  expect(screen.getByRole("button", { name: "Начать обработку" })).toBeTruthy();
});

test("a local indicator still toggles from the start button", () => {
  render(<ThinkingText />);
  const button = screen.getByRole("button", { name: "Начать обработку" });
  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  expect(button.textContent).toContain("Формирую ответ");
});

test("the accessible name is the visible caption, even when the label is blank", () => {
  const view = render(<ThinkingText label="   " active />);
  const button = screen.getByRole("button", { name: "Формирую ответ…" });
  expect(button.getAttribute("aria-label")).toBeNull();
  expect(button.getAttribute("aria-pressed")).toBe("true");
  expect(button.querySelector("[class*='animate-pulse']").className).toContain(
    "motion-safe:animate-pulse",
  );
  view.rerender(<ThinkingText idle="  " />);
  expect(screen.getByRole("button", { name: "Начать обработку" })).toBeTruthy();
});

test("defaultActive starts the indicator without a click", () => {
  render(<ThinkingText defaultActive />);
  expect(
    screen.getByRole("button", { name: "Формирую ответ…" }).getAttribute(
      "aria-pressed",
    ),
  ).toBe("true");
});
