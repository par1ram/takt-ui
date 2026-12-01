import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { GlassLens } from "../../components/motion/glass-lens";

afterEach(cleanup);

function lensOf(button) {
  return [...button.querySelectorAll("[aria-hidden='true']")].find((node) => node.style.backgroundSize);
}

function expectPaint(button, zoom) {
  const lens = lensOf(button);
  const width = button.clientWidth || 180;
  const height = button.clientHeight || 180;
  const radius = lens.offsetWidth / 2 || 32;
  const px = 0.58 * width;
  const py = 0.52 * height;
  expect(lens.style.backgroundSize).toBe(width * zoom + "px " + height * zoom + "px");
  const [x, y] = lens.style.backgroundPosition.split(" ").map(Number.parseFloat);
  expect(x).toBeCloseTo(radius - zoom * px, 4);
  expect(y).toBeCloseTo(radius - zoom * py, 4);
}

test("the lens starts from the same placement formula and keeps a custom label", () => {
  render(<GlassLens label="Орбита" image='https://cdn.example/a"b.png' />);
  const button = screen.getByRole("button", { name: "Орбита" });
  const note = document.getElementById(button.getAttribute("aria-describedby"));
  expect(note.hasAttribute("hidden")).toBe(false);
  expect(note.textContent).toContain("Лупа");
  expectPaint(button, 2);
  const lens = lensOf(button);
  expect(lens.style.backgroundImage).toBe('url(' + JSON.stringify('https://cdn.example/a"b.png') + ")");
  fireEvent.click(button);
  expect(screen.getByRole("button", { name: "Орбита" })).toBeTruthy();
  expect(screen.queryByText("Линза ×3")).toBeNull();
  expectPaint(button, 3);
});
