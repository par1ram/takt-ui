import "@happy-dom/global-registrator/register";
import { afterEach, beforeEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { hasReducedMotionListener, prefersReducedMotion } from "motion-dom";
import { HoldButton } from "../../components/motion/hold-button";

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

async function hold(button, ms) {
  await act(async () => {
    fireEvent.keyDown(button, { key: " " });
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

test("the action label and hold instruction are both in the button name", () => {
  render(<HoldButton label="Отправить" />);
  const button = screen.getByRole("button", { name: /Отправить/ });
  expect(button.getAttribute("aria-label")).toContain("Удерживайте");
  expect(screen.getByText("Отправить")).toBeTruthy();
  expect(screen.getByText("Удерживайте")).toBeTruthy();
  expect(screen.getByRole("progressbar")).toBeTruthy();
});

test("success waits for the promise and a rejection stays visible", async () => {
  let resolve = () => {};
  const onConfirm = mock(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  render(<HoldButton duration={0} resetAfter={60000} onConfirm={onConfirm} />);
  await hold(screen.getByRole("button"), 20);
  expect(screen.getByRole("button", { name: "Выполняется" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Подтверждено" })).toBeNull();
  await act(async () => resolve());
  expect(screen.getByRole("button", { name: "Подтверждено" })).toBeTruthy();
  cleanup();
  render(
    <HoldButton
      duration={0}
      onConfirm={() => Promise.reject(new Error("offline"))}
    />,
  );
  await hold(screen.getByRole("button", { name: /Удерживайте/ }), 20);
  expect(
    screen.getByRole("button", { name: "Ошибка подтверждения" }),
  ).toBeTruthy();
  expect(screen.getByText("Ошибка подтверждения")).toBeTruthy();
  expect(screen.queryByText("Подтверждено")).toBeNull();
});

test("releasing the hold early does not confirm", async () => {
  const onConfirm = mock();
  render(<HoldButton duration={400} onConfirm={onConfirm} />);
  const button = screen.getByRole("button", { name: /Удерживайте/ });
  await act(async () => {
    fireEvent.keyDown(button, { key: " " });
    await new Promise((resolve) => setTimeout(resolve, 30));
    fireEvent.keyUp(button, { key: " " });
    await new Promise((resolve) => setTimeout(resolve, 40));
  });
  expect(onConfirm).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: /Удерживайте/ })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Подтверждено" })).toBeNull();
});

test("an error stays until the button is pressed again", async () => {
  render(
    <HoldButton
      duration={0}
      resetAfter={0}
      onConfirm={() => Promise.reject(new Error("offline"))}
    />,
  );
  await hold(screen.getByRole("button", { name: /Удерживайте/ }), 20);
  expect(screen.getByText("Ошибка подтверждения")).toBeTruthy();
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
  });
  expect(screen.getByRole("button", { name: "Ошибка подтверждения" })).toBeTruthy();
  const button = screen.getByRole("button", { name: "Ошибка подтверждения" });
  fireEvent.keyDown(button, { key: " " });
  fireEvent.keyUp(button, { key: " " });
  expect(screen.getByRole("button", { name: /Удерживайте/ })).toBeTruthy();
  expect(screen.queryByText("Подтверждено")).toBeNull();
});

test("disabled and a pending promise ignore a new hold", async () => {
  const onConfirm = mock(() => new Promise(() => {}));
  const view = render(<HoldButton disabled duration={0} onConfirm={onConfirm} />);
  await hold(screen.getByRole("button"), 20);
  expect(onConfirm).not.toHaveBeenCalled();
  view.rerender(<HoldButton duration={0} onConfirm={onConfirm} />);
  await hold(screen.getByRole("button", { name: /Удерживайте/ }), 20);
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("button", { name: "Выполняется" }).disabled).toBe(true);
});

test("reduced motion does not fill the button before the hold duration ends", async () => {
  preferReduced(true);
  render(<HoldButton duration={200} />);
  const button = screen.getByRole("button");
  await hold(button, 80);
  const progress = button.querySelector("[role=progressbar]");
  const percent = Number(progress?.getAttribute("aria-valuenow"));
  expect(percent).toBeGreaterThan(0);
  expect(percent).toBeLessThan(100);
  expect(progress?.textContent).toMatch(/%$/);
  expect(button.querySelector("[data-fill]")?.getAttribute("data-fill")).toBe(
    "empty",
  );
  expect(button.getAttribute("aria-label")).not.toContain("Подтверждено");
});
