import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { BellButton } from "../../components/motion/bell-button";

afterEach(cleanup);

function preferReducedMotion() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query) => ({
      matches: String(query).includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {
        return false;
      },
    }),
  });
}

test("a controlled bell requests the next value and waits for it", () => {
  const changed = mock();
  const view = render(<BellButton value={false} onChange={changed} />);
  const button = screen.getByRole("button", { name: "Оповещения" });
  fireEvent.click(button);
  expect(changed.mock.calls).toEqual([[true]]);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  view.rerender(<BellButton value onChange={changed} />);
  expect(button.getAttribute("aria-pressed")).toBe("true");
});

test("defaultValue restores a saved subscription", () => {
  preferReducedMotion();
  render(<BellButton defaultValue />);
  const button = screen.getByRole("button", { name: "Оповещения" });
  expect(button.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("false");
});
