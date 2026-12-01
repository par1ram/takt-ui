import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");

window.matchMedia = () => ({
  matches: false,
  media: "",
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent() {
    return false;
  },
});

const { PageFlip } = await import("../../components/motion/page-flip");

afterEach(cleanup);

test("the button name includes the page and the visible cover text", () => {
  render(<PageFlip pages={["Форма", "Ритм", "Воздух"]} />);
  const button = screen.getByRole("button", { name: /Страница 1 из 3, Форма/ });
  expect(button.getAttribute("aria-label")).toContain("1 / 3");
  expect(button.getAttribute("aria-label")).toContain("TAKT");
  expect(screen.getByRole("status").textContent).toBe("Страница 1 из 3, Форма");
  fireEvent.keyDown(button, { key: "ArrowRight" });
  expect(screen.getByRole("button", { name: /Страница 2 из 3, Ритм/ })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toBe("Страница 2 из 3, Ритм");
});

test("clicks during a turn queue at most one extra page", () => {
  render(<PageFlip pages={["Форма", "Ритм", "Воздух"]} />);
  const button = screen.getByRole("button", { name: /Страница 1 из 3, Форма/ });
  act(() => {
    button.click();
    button.click();
    button.click();
    button.click();
    button.click();
  });
  expect(button.getAttribute("data-queued")).toBe("1");
  expect(screen.getByRole("button", { name: /Страница 2 из 3, Ритм/ })).toBeTruthy();
});
