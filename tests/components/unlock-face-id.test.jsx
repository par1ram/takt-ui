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

test("onScan marks success only after the promise resolves", async () => {
  const timers = captureScanTimer();
  const pending = Promise.withResolvers();
  const done = mock();
  try {
    render(<UnlockFaceId onDemoComplete={done} onScan={() => pending.promise} />);
    fireEvent.click(screen.getByRole("button", { name: /Начать сканирование/ }));
    expect(screen.getByText("Сканирование…")).toBeTruthy();
    expect(screen.queryByText(/Готово/)).toBeNull();
    expect(timers.pending.length).toBe(0);
    await act(async () => pending.resolve());
    expect(screen.getByText(/Готово/)).toBeTruthy();
    expect(done).toHaveBeenCalledTimes(1);
  } finally {
    timers.restore();
  }
});

test("a rejected scan shows the error and a late resolve does not unlock", async () => {
  const rejected = Promise.withResolvers();
  const late = Promise.withResolvers();
  const view = render(<UnlockFaceId onScan={() => rejected.promise} />);
  fireEvent.click(screen.getByRole("button", { name: /Начать сканирование/ }));
  await act(async () => rejected.reject(new Error("no")));
  expect(screen.getByText("Лицо не распознано")).toBeTruthy();
  expect(screen.queryByText(/Готово/)).toBeNull();
  view.rerender(<UnlockFaceId onScan={() => late.promise} />);
  fireEvent.click(screen.getByRole("button", { name: /Повторить сканирование/ }));
  fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
  await act(async () => late.resolve());
  expect(screen.queryByText(/Готово/)).toBeNull();
  expect(screen.getByText("Бриф проекта.fig")).toBeTruthy();
  expect(screen.getByRole("button", { name: /Начать сканирование/ })).toBeTruthy();
});

test("controlled scanning reports cancellation and stays put", () => {
  const cancel = mock();
  render(<UnlockFaceId status="scanning" onCancel={cancel} />);
  fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
  expect(cancel).toHaveBeenCalledTimes(1);
  expect(screen.getByText("Сканирование…")).toBeTruthy();
});
