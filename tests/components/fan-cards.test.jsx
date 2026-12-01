import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const animate = Element.prototype.animate;
Element.prototype.animate = function settledAnimate(...args) {
  const animation = animate.apply(this, args);
  animation.finished?.catch(() => {});
  return animation;
};
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { FanCards } from "../../components/motion/fan-cards";

afterEach(cleanup);

function raised(symbol) {
  return screen.getByText(symbol).closest("[aria-current='true']");
}

test("card labels stay available, and pointer or keys raise the same card", () => {
  render(<FanCards cards={["A", "B", "C"]} />);
  const label = screen.getByText("A");
  expect(label.getAttribute("aria-hidden")).toBeNull();
  expect(label.closest("[aria-hidden='true']")).toBeNull();
  expect(screen.getAllByText("01")[0].getAttribute("aria-hidden")).toBe("true");
  const button = screen.getByRole("button", { name: /A/ });
  expect(button.className).toContain("focus-visible:outline");
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  fireEvent.keyDown(button, { key: "ArrowRight" });
  expect(raised("A")).toBeTruthy();
  button.getBoundingClientRect = () => ({
    x: 0, y: 0, top: 0, left: 0, right: 300, bottom: 150, width: 300, height: 150, toJSON() {},
  });
  fireEvent.pointerMove(button, { pointerType: "touch", clientX: 20, clientY: 10 });
  expect(raised("A")).toBeTruthy();
  fireEvent.pointerMove(button, { pointerType: "mouse", clientX: 250, clientY: 10 });
  expect(raised("C")).toBeTruthy();
  fireEvent.keyDown(button, { key: "ArrowLeft" });
  expect(raised("B")).toBeTruthy();
  fireEvent.keyDown(button, { key: "End" });
  expect(raised("C")).toBeTruthy();
  fireEvent.keyDown(button, { key: "Home" });
  expect(raised("A")).toBeTruthy();
});

test("an empty fan stays focusable and a controlled open waits for the owner", () => {
  const changed = mock();
  const view = render(<FanCards cards={[]} open={false} onOpenChange={changed} />);
  const empty = screen.getByRole("button", { name: "Нет пунктов" });
  empty.focus();
  expect(document.activeElement).toBe(empty);
  expect(empty.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(empty);
  expect(changed.mock.calls).toEqual([[true]]);
  expect(empty.getAttribute("aria-expanded")).toBe("false");
  view.rerender(<FanCards cards={["A", "B"]} open onOpenChange={changed} />);
  const button = screen.getByRole("button", { name: /A/ });
  expect(button.getAttribute("aria-expanded")).toBe("true");
  fireEvent.keyDown(button, { key: "ArrowRight" });
  expect(raised("A")).toBeTruthy();
  view.rerender(<FanCards cards={["B"]} open />);
  expect(screen.queryByText("A")).toBeNull();
  expect(document.querySelector("[aria-current='true']")).toBeNull();
});
