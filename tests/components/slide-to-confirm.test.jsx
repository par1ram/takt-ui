import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { SlideToConfirm } from "../../components/motion/slide-to-confirm";

afterEach(cleanup);

test("a disabled slider ignores the keyboard and an enabled reset reports itself", () => {
  const confirm = mock();
  const reset = mock();
  const blocked = render(
    <SlideToConfirm disabled label="Отправка" onConfirm={confirm} onReset={reset} />,
  );
  const slider = screen.getByRole("slider", { name: "Отправка" });
  expect(slider.disabled).toBe(true);
  fireEvent.change(slider, { target: { value: "100" } });
  expect(confirm).not.toHaveBeenCalled();
  blocked.unmount();
  render(<SlideToConfirm label="Отправка" onConfirm={confirm} onReset={reset} />);
  const enabled = screen.getByRole("slider", { name: "Отправка" });
  fireEvent.change(enabled, { target: { value: "100" } });
  const thumb = document.querySelector("i.rounded-full");
  expect(thumb.style.left).toBe("");
  expect(thumb.parentElement.style.transform).toContain("translateX");
  expect(confirm).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Сбросить подтверждение" }));
  expect(reset).toHaveBeenCalledTimes(1);
  expect(enabled.value).toBe("0");
});

test("confirmation waits for the promise and a rejection returns the thumb", async () => {
  let finish = () => {};
  const confirm = mock(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const view = render(<SlideToConfirm onConfirm={confirm} />);
  const slider = screen.getByRole("slider");
  fireEvent.change(slider, { target: { value: "100" } });
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button", { name: "Сбросить подтверждение" })).toBeNull();
  await act(async () => {
    finish();
  });
  expect(screen.getByRole("button", { name: "Сбросить подтверждение" })).toBeTruthy();
  view.unmount();
  const rejected = mock(async () => {
    throw new Error("offline");
  });
  render(<SlideToConfirm onConfirm={rejected} />);
  await act(async () => {
    fireEvent.change(screen.getByRole("slider"), { target: { value: "100" } });
  });
  expect(screen.queryByRole("button", { name: "Сбросить подтверждение" })).toBeNull();
  expect(screen.getByRole("alert").textContent).toBe("Не удалось подтвердить");
  expect(screen.getByRole("slider").value).toBe("0");
});

test("clicks can arm, cancel, confirm and retry without dragging", async () => {
  const first = Promise.withResolvers();
  const second = Promise.withResolvers();
  const confirm = mock(() => confirm.mock.calls.length === 1 ? first.promise : second.promise);
  render(<SlideToConfirm onConfirm={confirm} />);
  const start = screen.getByRole("button", { name: "Подтвердить без жеста" });
  fireEvent.click(start);
  expect(confirm).not.toHaveBeenCalled();
  const commit = screen.getByRole("button", { name: "Подтвердить", exact: true });
  expect(document.activeElement).toBe(commit);
  fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
  expect(confirm).not.toHaveBeenCalled();
  expect(screen.getByRole("slider").value).toBe("0");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Подтвердить без жеста" }));

  fireEvent.click(screen.getByRole("button", { name: "Подтвердить без жеста" }));
  fireEvent.click(screen.getByRole("button", { name: "Подтвердить", exact: true }));
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("slider").disabled).toBe(true);
  expect(screen.getByRole("status").textContent).toBe("Подтверждаем…");
  await act(async () => { first.reject(new Error("offline")); });

  const retry = screen.getByRole("button", { name: "Повторить подтверждение" });
  expect(document.activeElement).toBe(retry);
  fireEvent.click(retry);
  expect(confirm).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Подтвердить", exact: true }));
  expect(confirm).toHaveBeenCalledTimes(2);
  await act(async () => { second.resolve(); });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Сбросить подтверждение" }));
  expect(screen.getByRole("status").textContent).toBe("Подтверждено");
});
