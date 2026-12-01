import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { GlassPlayer } from "../../components/motion/glass-player";

afterEach(cleanup);

test("an emptied element keeps the error until metadata loads", () => {
  render(<GlassPlayer src="https://example.invalid/missing.mp3" />);
  const audio = document.querySelector("audio");
  fireEvent.error(audio);
  expect(screen.getByRole("status").textContent).toContain("Аудио недоступно");
  fireEvent.emptied(audio);
  expect(screen.getByRole("status").textContent).toContain("Аудио недоступно");
  Object.defineProperty(audio, "duration", { configurable: true, value: 4 });
  fireEvent.loadedMetadata(audio);
  expect(screen.getByRole("status").textContent).not.toContain("Аудио недоступно");
});

test("playback progress scales instead of setting a width", () => {
  render(<GlassPlayer />);
  const audio = document.querySelector("audio");
  Object.defineProperty(audio, "currentTime", { configurable: true, value: 2 });
  fireEvent.timeUpdate(audio);
  const bar = document.querySelector("i.origin-left");
  expect(bar.style.transform).toBe("scaleX(0.25)");
  expect(bar.style.width).toBe("");
  expect(screen.getByRole("slider", { name: "Позиция воспроизведения" }).disabled).toBe(false);
});
