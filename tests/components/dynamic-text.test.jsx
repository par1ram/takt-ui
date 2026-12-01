import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const animate = Element.prototype.animate;
Element.prototype.animate = function settledAnimate(...args) {
  const animation = animate.apply(this, args);
  animation.finished?.catch(() => {});
  return animation;
};
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { DynamicText } from "../../components/motion/dynamic-text";

afterEach(cleanup);

test("an outside index chooses the word and click reports the next one", () => {
  const changed = mock();
  const view = render(
    <DynamicText words={["альфа", "бета", "гамма"]} index={1} onChange={changed} />,
  );
  expect(screen.getByText("бета")).toBeTruthy();
  fireEvent.click(screen.getByRole("button"));
  expect(changed.mock.calls).toEqual([[2]]);
  expect(screen.getByText("бета")).toBeTruthy();
  view.rerender(
    <DynamicText words={["альфа", "бета", "гамма"]} index={2} onChange={changed} />,
  );
  expect(screen.getByText("гамма")).toBeTruthy();
});

test("without an index the button advances the word itself", () => {
  render(<DynamicText words={["альфа", "бета"]} />);
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByText("бета")).toBeTruthy();
});

test("an empty word list stays focusable and a replaced list starts at the first word", () => {
  const view = render(<DynamicText words={[]} prefix="Создавай" />);
  const empty = screen.getByRole("button", { name: /Создавай/ });
  expect(empty.textContent).toContain("Нет данных");
  empty.focus();
  expect(document.activeElement).toBe(empty);
  view.rerender(<DynamicText words={["раз", "два", "три"]} prefix="Создавай" />);
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByText("два")).toBeTruthy();
  view.rerender(<DynamicText words={["альфа", "бета"]} prefix="Создавай" />);
  expect(screen.getByRole("button").textContent).toContain("альфа");
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("button").textContent).toContain("бета");
});
