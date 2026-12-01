import "@happy-dom/global-registrator/register";
import { afterEach, beforeEach, expect, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { hasReducedMotionListener, prefersReducedMotion } from "motion-dom";
import { HoldToPublish } from "../../components/motion/hold-to-publish";

afterEach(cleanup);
beforeEach(() => preferReduced(false));

function preferReduced(reduced) {
  prefersReducedMotion.current = reduced;
  if (hasReducedMotionListener.current) return;
  window.matchMedia = () => ({
    matches: reduced,
    media: "(prefers-reduced-motion: reduce)",
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent() {
      return false;
    },
  });
}

test("publish instructions stay visible and width is not an animated style", () => {
  render(<HoldToPublish label="Выпустить" />);
  const button = screen.getByRole("button", { name: /Выпустить/ });
  expect(button.getAttribute("aria-label")).toContain("Удерживайте");
  expect(screen.getByText("Удерживайте")).toBeTruthy();
  expect(screen.getByRole("progressbar")).toBeTruthy();
  expect(button.style.width).toBe("");
  expect(button.className).toContain("w-[220px]");
});

test("publication is announced only after the promise resolves", async () => {
  let resolve = () => {};
  render(
    <HoldToPublish
      duration={0}
      onPublish={() =>
        new Promise((done) => {
          resolve = done;
        })
      }
    />,
  );
  const button = screen.getByRole("button");
  await act(async () => {
    fireEvent.keyDown(button, { key: " " });
    await new Promise((done) => setTimeout(done, 20));
  });
  expect(screen.getByRole("button", { name: "Публикуем" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Опубликовано" })).toBeNull();
  await act(async () => resolve());
  expect(screen.getByRole("button", { name: "Опубликовано" })).toBeTruthy();
  expect(screen.getByText("Опубликовано")).toBeTruthy();
});

test("a rejected publish stays on the button as text", async () => {
  render(
    <HoldToPublish
      duration={0}
      onPublish={() => Promise.reject(new Error("offline"))}
    />,
  );
  const button = screen.getByRole("button");
  await act(async () => {
    fireEvent.keyDown(button, { key: " " });
    await new Promise((done) => setTimeout(done, 20));
  });
  expect(screen.getByText("Не удалось опубликовать")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Опубликовано" })).toBeNull();
});

test("reduced motion keeps the fill empty until the hold duration ends", async () => {
  preferReduced(true);
  render(<HoldToPublish duration={80} />);
  const button = screen.getByRole("button");
  await act(async () => {
    fireEvent.keyDown(button, { key: " " });
    await new Promise((done) => setTimeout(done, 20));
  });
  expect(button.querySelector("[data-fill]")?.getAttribute("data-fill")).toBe(
    "empty",
  );
});
