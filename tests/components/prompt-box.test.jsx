import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { PromptBox } from "../../components/motion/prompt-box";

afterEach(cleanup);

test("a controlled value stays with the parent and a rejected send is visible", async () => {
  const change = mock();
  const send = mock(() => Promise.reject(new Error("offline")));
  const view = render(<PromptBox value="черновик" onChange={change} onSend={send} />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "ещё" } });
  expect(change.mock.calls).toEqual([["ещё"]]);
  expect(screen.getByRole("textbox").value).toBe("черновик");
  view.rerender(<PromptBox value="ещё" onChange={change} onSend={send} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Отправить" }));
  });
  expect(send.mock.calls[0][0]).toBe("ещё");
  expect(screen.getByRole("alert").textContent).toContain("Не удалось отправить");
  expect(screen.getByRole("textbox").value).toBe("ещё");
});

test("cancel aborts the request and a late success does not clear the draft", async () => {
  const pending = Promise.withResolvers();
  let signal;
  const send = mock((_text, next) => {
    signal = next;
    return pending.promise;
  });
  render(<PromptBox value="вопрос" onSend={send} />);
  fireEvent.click(screen.getByRole("button", { name: "Отправить" }));
  fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
  expect(signal.aborted).toBe(true);
  await act(async () => pending.resolve());
  expect(screen.queryByRole("button", { name: "Редактировать прошлый запрос" })).toBeNull();
  expect(screen.getByRole("textbox").value).toBe("вопрос");
  expect(screen.getByRole("status").textContent).toContain("Отмена");
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Запрос" }));
});
