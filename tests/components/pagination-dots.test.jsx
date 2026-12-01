import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { PaginationDots } from "../../components/motion/pagination-dots";

afterEach(cleanup);

test("value owns the page so an external swipe can move the dots", () => {
  const change = mock();
  const view = render(<PaginationDots pages={5} value={0} onChange={change} />);
  fireEvent.click(screen.getByRole("button", { name: "Страница 3" }));
  expect(change.mock.calls).toEqual([[2]]);
  expect(screen.getByRole("button", { name: "Страница 1" }).getAttribute("aria-current")).toBe("page");
  view.rerender(<PaginationDots pages={5} value={2} onChange={change} />);
  expect(screen.getByRole("button", { name: "Страница 3" }).getAttribute("aria-current")).toBe("page");
  const idle = screen.getByRole("button", { name: "Страница 1" }).querySelector("i");
  const active = screen.getByRole("button", { name: "Страница 3" }).querySelector("i");
  expect(idle.className).not.toContain("opacity");
  expect(idle.className).toContain("bg-foreground");
  expect(active.className).toContain("bg-primary");
  expect(active.className).not.toContain("opacity");
  expect(active.style.transform).toBe("scaleX(1)");
  expect(idle.style.transform).toBe("scaleX(0.333)");
});

test("arrow keys move an uncontrolled pager", () => {
  render(<PaginationDots pages={4} />);
  const group = screen.getByRole("button", { current: "page" }).parentElement;
  fireEvent.keyDown(group, { key: "ArrowRight" });
  expect(screen.getByRole("button", { name: "Страница 2" }).getAttribute("aria-current")).toBe("page");
  fireEvent.keyDown(group, { key: "End" });
  expect(screen.getByRole("button", { name: "Страница 4" }).getAttribute("aria-current")).toBe("page");
});
