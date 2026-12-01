import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { MorphPopover } from "../../components/motion/morph-popover";

afterEach(cleanup);

function openAndType(value) {
  fireEvent.click(screen.getByRole("button", { name: "Обратная связь" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Текст отзыва" }), {
    target: { value },
  });
}

test("a rejected submit stays editable and the send control is really disabled while busy", async () => {
  const pending = Promise.withResolvers();
  const submit = mock()
    .mockImplementationOnce(() => pending.promise)
    .mockRejectedValueOnce(new Error("offline"));
  render(<MorphPopover onSubmit={submit} />);
  openAndType("Текст");
  fireEvent.click(screen.getByRole("button", { name: "Отправить" }));
  const sending = screen.getByRole("button", { name: "Отправка…" });
  expect(sending.disabled).toBe(true);
  expect(sending.getAttribute("aria-disabled")).toBeNull();
  await act(async () => {
    pending.reject(new Error("offline"));
  });
  expect(screen.getByRole("alert").textContent).toContain("Не удалось отправить");
  expect(screen.getByRole("textbox").value).toBe("Текст");
  expect(screen.queryByText("Спасибо за отзыв")).toBeNull();
  const retry = screen.getByRole("button", { name: "Отправить" });
  expect(retry.disabled).toBe(false);
  await act(async () => {
    fireEvent.click(retry);
  });
  expect(screen.getByRole("alert").textContent).toContain("Не удалось отправить");
});

test("a click outside closes the panel and returns focus to the trigger", () => {
  render(<MorphPopover />);
  const trigger = screen.getByRole("button", { name: "Обратная связь" });
  fireEvent.click(trigger);
  expect(screen.getByRole("textbox", { name: "Текст отзыва" })).toBeTruthy();
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Обратная связь" }),
  );
});

test("closing aborts a hung submit before it can show success", async () => {
  const pending = Promise.withResolvers();
  const submit = mock(() => pending.promise);
  const view = render(<MorphPopover onSubmit={submit} />);
  openAndType("Текст");
  fireEvent.click(screen.getByRole("button", { name: "Отправить" }));
  const signal = submit.mock.calls[0][1];
  fireEvent.click(screen.getByRole("button", { name: "Закрыть" }));
  expect(signal.aborted).toBe(true);
  await act(async () => {
    pending.resolve();
  });
  expect(screen.queryByText("Спасибо за отзыв")).toBeNull();
  view.unmount();
});
