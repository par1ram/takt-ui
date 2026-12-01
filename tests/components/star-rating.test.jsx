import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { StarRating } from "../../components/motion/star-rating";

afterEach(cleanup);

test("a saved rating comes back through value and stays until the owner updates it", () => {
  const changed = mock();
  const view = render(<StarRating value={4} onChange={changed} />);
  const saved = screen.getByRole("button", { name: "4 из 5" });
  expect(saved.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "2 из 5" }));
  expect(changed.mock.calls).toEqual([[2]]);
  expect(saved.getAttribute("aria-pressed")).toBe("true");
  view.rerender(<StarRating value={2} onChange={changed} />);
  expect(screen.getByRole("button", { name: "2 из 5" }).getAttribute("aria-pressed")).toBe("true");
  expect(saved.getAttribute("aria-pressed")).toBe("false");
});

test("the same star clears the rating, and a value past five is drawn as five", () => {
  const changed = mock();
  const view = render(<StarRating defaultValue={3} onChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "3 из 5" }));
  expect(changed.mock.calls).toEqual([[0]]);
  expect(document.querySelector("output").textContent).toBe("0/5");
  view.rerender(<StarRating value={9} />);
  expect(document.querySelector("output").textContent).toBe("5/5");
  expect(screen.getByRole("button", { name: "5 из 5" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: "4 из 5" }).getAttribute("aria-pressed")).toBe("false");
});

test("defaultValue restores a rating without keeping later clicks from updating it", () => {
  render(<StarRating defaultValue={3} />);
  const star = screen.getByRole("button", { name: "5 из 5" });
  expect(screen.getByRole("button", { name: "3 из 5" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(star);
  expect(star.getAttribute("aria-pressed")).toBe("true");
});

test("arrows change the rating and the group name is the visible score", () => {
  const changed = mock();
  render(<StarRating onChange={changed} />);
  const group = screen.getByRole("group");
  expect(group.getAttribute("aria-labelledby")).toBeTruthy();
  expect(group.textContent).toContain("0/5");
  const first = screen.getByRole("button", { name: "1 из 5" });
  first.focus();
  fireEvent.keyDown(group, { key: "ArrowRight" });
  expect(changed.mock.calls).toEqual([[1]]);
  expect(first.getAttribute("aria-pressed")).toBe("true");
  fireEvent.keyDown(group, { key: "End" });
  expect(screen.getByRole("button", { name: "5 из 5" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.keyDown(group, { key: "Home" });
  expect(document.querySelector("output").textContent).toBe("0/5");
});

test("a disabled rating ignores clicks", () => {
  const changed = mock();
  render(<StarRating value={2} disabled onChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "4 из 5" }));
  expect(changed).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "2 из 5" }).getAttribute("aria-pressed")).toBe("true");
});
