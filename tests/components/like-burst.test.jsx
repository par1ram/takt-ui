import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { LikeBurst } from "../../components/motion/like-burst";

afterEach(cleanup);

test("unliking a counted mark decreases the total by one", () => {
  const change = mock();
  render(<LikeBurst likes={3} defaultLiked onChange={change} />);
  const button = screen.getByRole("button", { name: "Нравится, 3" });
  expect(button.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(button);
  expect(change.mock.calls).toEqual([[false]]);
  expect(screen.getByRole("button", { name: "Нравится, 2" }).getAttribute("aria-pressed")).toBe(
    "false",
  );
});

test("a controlled like waits for the owner's count", () => {
  const change = mock();
  const view = render(<LikeBurst likes={4} liked onChange={change} />);
  const button = screen.getByRole("button", { name: "Нравится, 4" });
  fireEvent.click(button);
  expect(change.mock.calls).toEqual([[false]]);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  view.rerender(<LikeBurst likes={3} liked={false} onChange={change} />);
  expect(screen.getByRole("button", { name: "Нравится, 3" }).getAttribute("aria-pressed")).toBe(
    "false",
  );
});

test("a non-finite count is visible as not-a-number and a disabled control does not toggle", () => {
  const change = mock();
  const view = render(<LikeBurst likes={Number.NaN} onChange={change} />);
  const invalid = screen.getByRole("button", { name: "Нравится, не число" });
  expect(invalid.textContent).toContain("не число");
  fireEvent.click(invalid);
  expect(change.mock.calls).toEqual([[true]]);
  view.unmount();
  render(<LikeBurst likes={2} disabled onChange={change} />);
  const locked = screen.getByRole("button", { name: "Нравится, 2" });
  expect(locked.disabled).toBe(true);
  fireEvent.click(locked);
  expect(change).toHaveBeenCalledTimes(1);
  expect(locked.getAttribute("aria-pressed")).toBe("false");
});
