import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";

const nativeAnimate = Element.prototype.animate;
Element.prototype.animate = function animate(...args) {
  const animation = nativeAnimate.apply(this, args);
  void animation.finished?.catch(() => {});
  return animation;
};
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { UnlockFaceId } from "../../components/motion/unlock-face-id";

afterEach(cleanup);

function captureScanTimer() {
  const realSet = globalThis.setTimeout;
  const realClear = globalThis.clearTimeout;
  const pending = [];
  globalThis.setTimeout = ((fn, ms, ...args) => {
    if (ms === 1800 && typeof fn === "function") {
      pending.push(() => fn(...args));
      return 1800;
    }
    return realSet(fn, ms, ...args);
  });
  globalThis.clearTimeout = ((id, ...args) => {
    if (id === 1800) return;
    return realClear(id, ...args);
  });
  return {
    pending,
    restore() {
      globalThis.setTimeout = realSet;
      globalThis.clearTimeout = realClear;
    },
  };
}

test("cancel drops a late success timer", () => {
  const timers = captureScanTimer();
  try {
    render(<UnlockFaceId />);
    fireEvent.click(screen.getByRole("button", { name: /Начать сканирование/ }));
    const scanning = screen.getByRole("button", { name: /Сканирование/ });
    expect(scanning.disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
    expect(screen.getByRole("button", { name: /Начать сканирование/ })).toBeTruthy();
    act(() => {
      for (const timer of timers.pending) timer();
    });
    expect(screen.queryByText(/Готово/)).toBeNull();
  } finally {
    timers.restore();
  }
});

test("the demo timer still reaches success when the scan is not cancelled", () => {
  const timers = captureScanTimer();
  try {
    const done = mock();
    render(<UnlockFaceId onDemoComplete={done} />);
    fireEvent.click(screen.getByRole("button", { name: /Начать сканирование/ }));
    act(() => {
      for (const timer of timers.pending) timer();
    });
    expect(screen.getByText(/Готово/)).toBeTruthy();
    expect(done).toHaveBeenCalledTimes(1);
  } finally {
    timers.restore();
  }
});

test("controlled scanning reports cancellation and stays put", () => {
  const cancel = mock();
  render(<UnlockFaceId status="scanning" onCancel={cancel} />);
  fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Сканирование…")).toBeTruthy();
});
