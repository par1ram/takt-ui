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
