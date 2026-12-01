import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const animate = Element.prototype.animate;
Element.prototype.animate = function settledAnimate(...args) {
  const animation = animate.apply(this, args);
  animation.finished?.catch(() => {});
  return animation;
};
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { FlipCounter } from "../../components/motion/flip-counter";

afterEach(cleanup);

function reading() {
  return document.querySelector("output .sr-only").textContent;
}

test("value stays under the owner until the next number arrives", () => {
  const changed = mock();
  const view = render(<FlipCounter value={4} min={0} max={9} onValueChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Увеличить" }));
  expect(changed.mock.calls).toEqual([[5]]);
  expect(reading()).toBe("4");
  view.rerender(<FlipCounter value={5} min={0} max={9} onValueChange={changed} />);
  expect(reading()).toBe("5");
});

test("disabled keeps the shown number and stays focusable", () => {
  const changed = mock();
  render(<FlipCounter value={4} disabled onValueChange={changed} />);
  const group = screen.getByRole("group");
  expect(group.tabIndex).toBe(0);
  fireEvent.keyDown(group, { key: "ArrowUp" });
  expect(changed).not.toHaveBeenCalled();
  expect(reading()).toBe("4");
  expect(screen.getByRole("button", { name: "Увеличить" }).disabled).toBe(true);
  expect(screen.getByRole("button", { name: "Уменьшить" }).disabled).toBe(true);
});

test("reduced motion still steps the number", () => {
  const original = window.matchMedia;
  window.matchMedia = () => ({
    matches: true,
    media: "(prefers-reduced-motion: reduce)",
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent() {
      return false;
    },
  });
  render(<FlipCounter defaultValue={1} />);
  fireEvent.click(screen.getByRole("button", { name: "Увеличить" }));
  expect(reading()).toBe("2");
  window.matchMedia = original;
});

test("an uncontrolled counter clamps when the range shrinks", () => {
  const view = render(<FlipCounter defaultValue={8} min={0} max={9} />);
  expect(reading()).toBe("8");
  view.rerender(<FlipCounter min={0} max={3} />);
  expect(reading()).toBe("3");
  expect(screen.getByRole("button", { name: "Увеличить" }).disabled).toBe(true);
});
