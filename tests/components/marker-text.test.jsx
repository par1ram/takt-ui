import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { MarkerText } from "../../components/motion/marker-text";

afterEach(cleanup);

test("pressed waits for the owner and still toggles locally without it", () => {
  const change = mock();
  const view = render(
    <MarkerText text="Тезис" pressed={false} onPressedChange={change} />,
  );
  const button = screen.getByRole("button", { name: "Тезис" });
  fireEvent.click(button);
  expect(change.mock.calls).toEqual([[true]]);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  view.rerender(<MarkerText text="Тезис" pressed onPressedChange={change} />);
  expect(button.getAttribute("aria-pressed")).toBe("true");

  cleanup();
  render(<MarkerText text="Локально" />);
  const local = screen.getByRole("button", { name: "Локально" });
  fireEvent.click(local);
  expect(local.getAttribute("aria-pressed")).toBe("true");
});

test("a new phrase starts unmarked and an empty phrase stays focusable", () => {
  const view = render(<MarkerText text="Тезис" />);
  fireEvent.click(screen.getByRole("button", { name: "Тезис" }));
  view.rerender(<MarkerText text="Другой" />);
  const next = screen.getByRole("button", { name: "Другой" });
  expect(next.getAttribute("aria-pressed")).toBe("false");
  view.rerender(<MarkerText text="Другой" pressed />);
  expect(next.getAttribute("aria-pressed")).toBe("true");
  view.rerender(<MarkerText text="" />);
  const empty = screen.getByRole("button");
  empty.focus();
  expect(document.activeElement).toBe(empty);
});
