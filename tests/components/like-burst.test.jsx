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
