import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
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
const { prefersReducedMotion } = await import("motion-dom");

afterEach(cleanup);

test("the button name includes the page and the visible cover text", () => {
  render(<PageFlip pages={["Форма", "Ритм", "Воздух"]} />);
  const button = screen.getByRole("button", { name: "TAKT 1 / 3 Форма" });
  expect(button.getAttribute("aria-label")).toContain("1 / 3");
  expect(button.getAttribute("aria-label")).toContain("TAKT");
  expect(screen.getByRole("status").textContent).toBe("Страница 1 из 3, Форма");
  fireEvent.keyDown(button, { key: "ArrowRight" });
  expect(screen.getByRole("button", { name: "TAKT 2 / 3 Ритм" })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toBe("Страница 2 из 3, Ритм");
});

test("an empty book announces itself, and the page number stays with the parent", () => {
  const changed = mock();
  const view = render(<PageFlip pages={[]} />);
  const empty = screen.getByRole("status");
  expect(empty.textContent).toBe("Страниц нет");
  expect(empty.tabIndex).toBe(0);
  expect(screen.queryByRole("button")).toBeNull();
  empty.focus();
  expect(document.activeElement).toBe(empty);
  view.rerender(
    <PageFlip pages={["Форма", "Ритм"]} index={0} onIndexChange={changed} />,
  );
  fireEvent.keyDown(screen.getByRole("button", { name: /Форма/ }), { key: "ArrowRight" });
  expect(changed.mock.calls).toEqual([[1]]);
  expect(screen.getByRole("status").textContent).toBe("Страница 1 из 2, Форма");
  view.rerender(
    <PageFlip pages={["Форма", "Ритм"]} index={1} onIndexChange={changed} />,
  );
  expect(screen.getByRole("status").textContent).toBe("Страница 2 из 2, Ритм");
});

test("clicks during a turn queue at most one extra page", () => {
  render(<PageFlip pages={["Форма", "Ритм", "Воздух"]} />);
  const button = screen.getByRole("button", { name: "TAKT 1 / 3 Форма" });
  act(() => {
    button.click();
    button.click();
    button.click();
    button.click();
    button.click();
  });
  expect(button.getAttribute("data-queued")).toBe("1");
  expect(screen.getByRole("button", { name: "TAKT 2 / 3 Ритм" })).toBeTruthy();
  expect(document.body.innerHTML).toContain("motion-reduce:hidden");
});

test("escape cancels the turn and a new list opens on the first page", () => {
  const view = render(<PageFlip pages={["Форма", "Ритм", "Воздух"]} />);
  const button = screen.getByRole("button", { name: "TAKT 1 / 3 Форма" });
  fireEvent.click(button);
  expect(screen.getByRole("status").textContent).toBe("Страница 2 из 3, Ритм");
  fireEvent.keyDown(button, { key: "Escape" });
  expect(button.getAttribute("data-queued")).toBe("0");
  expect(screen.getByRole("status").textContent).toBe("Страница 1 из 3, Форма");
  fireEvent.keyDown(button, { key: "ArrowRight" });
  view.rerender(<PageFlip pages={["Воздух"]} />);
  expect(screen.getByRole("status").textContent).toBe("Страница 1 из 1, Воздух");
  screen.getByRole("button").focus();
  view.rerender(<PageFlip pages={[]} />);
  expect(document.activeElement).toBe(screen.getByRole("status"));
});

test("reduced motion swaps the page without a queue", () => {
  const previousMedia = window.matchMedia;
  const previous = prefersReducedMotion.current;
  window.matchMedia = () => ({
    matches: true,
    media: "(prefers-reduced-motion)",
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    },
  });
  prefersReducedMotion.current = true;
  try {
    render(<PageFlip pages={["Форма", "Ритм", "Воздух"]} />);
    const button = screen.getByRole("button", { name: "TAKT 1 / 3 Форма" });
    fireEvent.keyDown(button, { key: "ArrowRight" });
    fireEvent.keyDown(button, { key: "ArrowRight" });
    expect(button.getAttribute("data-queued")).toBe("0");
    expect(screen.getByRole("status").textContent).toBe("Страница 3 из 3, Воздух");
  } finally {
    prefersReducedMotion.current = previous;
    window.matchMedia = previousMedia;
  }
});
