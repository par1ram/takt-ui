import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { MusicToggle } from "../../components/motion/music-toggle";

afterEach(cleanup);

test("pressed owns the toggle and defaultOn only seeds a local one", () => {
  const change = mock();
  const view = render(<MusicToggle pressed={false} defaultOn onChange={change} />);
  const button = screen.getByRole("button", { name: "Музыка Выключена" });
  expect(button.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(button);
  expect(change.mock.calls).toEqual([[true]]);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  view.rerender(<MusicToggle pressed onChange={change} />);
  const on = screen.getByRole("button", { name: "Музыка Включена" });
  expect(on.getAttribute("aria-pressed")).toBe("true");
  const durations = [...on.querySelectorAll("i")].map((bar) => bar.style.animationDuration);
  expect(durations).toEqual(["520ms", "610ms", "700ms", "790ms"]);
  for (const bar of on.querySelectorAll("i")) {
    expect(bar.className).not.toContain("animation-duration");
  }
});

test("a local toggle starts from defaultOn", () => {
  render(<MusicToggle defaultOn />);
  const button = screen.getByRole("button", { name: "Музыка Включена" });
  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  expect(button.querySelector("i").style.animationDuration).toBe("");
});
