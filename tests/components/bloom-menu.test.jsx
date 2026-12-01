import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { BloomMenu } from "../../components/motion/bloom-menu";

afterEach(cleanup);

function silenceAnimations() {
  Element.prototype.animate = () => {
    const finished = Promise.resolve();
    return {
      finished,
      ready: finished,
      cancel() {},
      finish() {},
      play() {},
      pause() {},
      persist() {},
      commitStyles() {},
      addEventListener() {},
      removeEventListener() {},
      playState: "finished",
      currentTime: 0,
    };
  };
}

test("arrows, home and end move focus between the trigger and actions", () => {
  silenceAnimations();
  const selected = mock();
  render(<BloomMenu onSelect={selected} />);
  const trigger = screen.getByRole("button", { name: "Действия" });
  const menuId = trigger.getAttribute("aria-controls");
  expect(menuId).toBeTruthy();
  expect(document.getElementById(menuId)).toBeTruthy();
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  const photo = screen.getByRole("button", { name: "Фото" });
  const sound = screen.getByRole("button", { name: "Звук" });
  const text = screen.getByRole("button", { name: "Текст" });
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(photo);
  fireEvent.keyDown(photo, { key: "ArrowRight" });
  expect(document.activeElement).toBe(sound);
  fireEvent.keyDown(sound, { key: "End" });
  expect(document.activeElement).toBe(text);
  fireEvent.keyDown(text, { key: "Home" });
  expect(document.activeElement).toBe(photo);
  fireEvent.keyDown(photo, { key: "ArrowUp" });
  expect(document.activeElement).toBe(text);
  fireEvent.keyDown(text, { key: "Escape" });
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "Звук" }));
  expect(selected.mock.calls).toEqual([["Звук"]]);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(trigger);
});
