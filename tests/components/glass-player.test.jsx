import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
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

test("playback, position, repeat and silence stay with the parent", () => {
  const playing = mock();
  const time = mock();
  const loop = mock();
  const muted = mock();
  const view = render(
    <GlassPlayer
      playing={false}
      time={1}
      loop={false}
      muted={false}
      onPlayingChange={playing}
      onTimeChange={time}
      onLoopChange={loop}
      onMutedChange={muted}
    />,
  );
  const audio = document.querySelector("audio");
  Object.defineProperty(audio, "currentTime", { configurable: true, value: 3 });
  fireEvent.play(audio);
  fireEvent.timeUpdate(audio);
  fireEvent.click(screen.getByRole("button", { name: "Повторять трек" }));
  fireEvent.click(screen.getByRole("button", { name: "Без звука" }));
  expect(playing.mock.calls).toEqual([[true]]);
  expect(time.mock.calls[0]).toEqual([3]);
  expect(loop.mock.calls).toEqual([[true]]);
  expect(muted.mock.calls).toEqual([[true]]);
  expect(screen.getByRole("button", { name: "Воспроизвести" })).toBeTruthy();
  expect(screen.getByRole("slider").value).toBe("1");
  expect(screen.getByRole("button", { name: "Повторять трек" }).getAttribute("aria-pressed")).toBe("false");
  view.rerender(
    <GlassPlayer playing time={3} loop muted onPlayingChange={playing} onTimeChange={time} onLoopChange={loop} onMutedChange={muted} />,
  );
  expect(screen.getByRole("button", { name: "Пауза" })).toBeTruthy();
  expect(screen.getByRole("slider").value).toBe("3");
  expect(screen.getByRole("button", { name: "Без звука" }).getAttribute("aria-pressed")).toBe("true");
});
