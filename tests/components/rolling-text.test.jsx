import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { RollingText } from "../../components/motion/rolling-text";

afterEach(cleanup);

test("an uncontrolled list advances through the provided words", () => {
  render(<RollingText words={["Альфа", "Бета"]} />);
  const button = screen.getByRole("button");
  expect(button.getAttribute("aria-label")).toBe("Альфа");
  fireEvent.click(button);
  expect(button.getAttribute("aria-label")).toBe("Бета");
});

test("a controlled index stays with the parent", () => {
  const change = mock();
  const view = render(<RollingText words={["Альфа", "Бета"]} index={0} onIndexChange={change} />);
  fireEvent.click(screen.getByRole("button"));
  expect(change).toHaveBeenCalledWith(1);
  expect(screen.getByRole("button").getAttribute("aria-label")).toContain("Альфа");
  view.rerender(<RollingText words={["Альфа", "Бета"]} index={1} onIndexChange={change} />);
  expect(screen.getByRole("button").getAttribute("aria-label")).toContain("Бета");
  fireEvent.keyDown(screen.getByRole("button"), { key: "ArrowLeft" });
  expect(change).toHaveBeenLastCalledWith(0);
});

test("an empty list stays focusable and a shorter list keeps the clamped word", () => {
  const view = render(<RollingText words={["Альфа", "Бета", "Гамма"]} defaultIndex={2} />);
  const button = screen.getByRole("button", { name: "Гамма" });
  button.focus();
  view.rerender(<RollingText words={["Альфа", "Бета"]} />);
  expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Бета");
  view.rerender(<RollingText words={["Альфа", "Бета", "Гамма"]} />);
  expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Бета");
  view.rerender(<RollingText words={[]} />);
  const empty = screen.getByRole("button", { name: "Надписей нет" });
  expect(empty).toBe(document.activeElement);
  expect(empty.getAttribute("aria-label")).toBeNull();
});

test("reduced motion still changes the word", () => {
  const previous = window.matchMedia;
  window.matchMedia = (query) => ({
    matches: String(query).includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    },
  });
  try {
    render(<RollingText words={["Альфа", "Бета"]} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Бета");
  } finally {
    window.matchMedia = previous;
  }
});
