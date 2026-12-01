import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { LoadingSuccess } from "../../components/motion/loading-success";

afterEach(cleanup);

test("a rejected run can be retried and the control does not animate its width", async () => {
  const run = mock(() => Promise.reject(new Error("offline")));
  render(<LoadingSuccess onRun={run} />);
  const button = screen.getByRole("button", { name: "Запустить" });
  expect(button.className).not.toContain("transition-[width");
  await act(async () => {
    fireEvent.click(button);
  });
  const retry = screen.getByRole("button", { name: "Повторить" });
  expect(retry.disabled).toBe(false);
  expect(screen.queryByRole("button", { name: "Готово" })).toBeNull();
});

test("unmounting aborts a hung run and ignores its later success", async () => {
  const pending = Promise.withResolvers();
  const run = mock(() => pending.promise);
  const view = render(<LoadingSuccess onRun={run} />);
  fireEvent.click(screen.getByRole("button", { name: "Запустить" }));
  expect(screen.getByRole("button", { name: "Выполняется" }).disabled).toBe(true);
  const signal = run.mock.calls[0][0];
  view.unmount();
  expect(signal.aborted).toBe(true);
  await act(async () => {
    pending.resolve();
  });
});

test("success stays hidden until the returned promise resolves, and the busy label is visible", async () => {
  const pending = Promise.withResolvers();
  const run = mock(() => pending.promise);
  render(<LoadingSuccess onRun={run} />);
  fireEvent.click(screen.getByRole("button", { name: "Запустить" }));
  const busy = screen.getByRole("button", { name: "Выполняется" });
  expect(busy.disabled).toBe(true);
  expect(busy.textContent).toContain("Выполняется");
  expect(busy.querySelector(".sr-only")).toBeNull();
  expect(screen.queryByText("Готово")).toBeNull();
  await act(async () => {
    pending.resolve();
  });
  const done = screen.getByRole("button", { name: "Готово" });
  expect(done.textContent).toContain("Готово");
  expect(done.className).not.toContain("transition-[width");
});

test("a disabled button does not start a run", () => {
  const run = mock(() => Promise.resolve());
  render(<LoadingSuccess disabled onRun={run} />);
  fireEvent.click(screen.getByRole("button", { name: "Запустить" }));
  expect(run).not.toHaveBeenCalled();
  expect(screen.queryByText("Готово")).toBeNull();
});
