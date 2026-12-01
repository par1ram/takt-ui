import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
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

test("a controlled menu waits to open and an empty menu keeps the trigger", () => {
  silenceAnimations();
  const changed = mock();
  const view = render(<BloomMenu open={false} onOpenChange={changed} />);
  const trigger = screen.getByRole("button", { name: "Действия" });
  fireEvent.click(trigger);
  expect(changed.mock.calls).toEqual([[true]]);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(screen.queryByRole("button", { name: "Фото" })).toBeNull();
  view.rerender(<BloomMenu open onOpenChange={changed} />);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
  expect(screen.getByRole("button", { name: "Фото" })).toBeTruthy();
  view.unmount();
  render(<BloomMenu actions={[]} />);
  const empty = screen.getByRole("button", { name: "Действия" });
  expect(document.querySelector("[aria-live]")?.textContent).toBe("Действия");
  empty.focus();
  fireEvent.keyDown(empty, { key: "ArrowDown" });
  expect(empty.getAttribute("aria-expanded")).toBe("true");
  expect(document.activeElement).toBe(empty);
  expect(screen.queryByRole("button", { name: "Фото" })).toBeNull();
});

test("a rejected action does not close the menu", async () => {
  silenceAnimations();
  const selected = mock(() => Promise.reject(new Error("no")));
  render(<BloomMenu onSelect={selected} />);
  const trigger = screen.getByRole("button", { name: "Действия" });
  fireEvent.click(trigger);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Звук" }));
  });
  expect(selected).toHaveBeenCalledTimes(1);
  expect(trigger.getAttribute("aria-expanded")).toBe("true");
});
