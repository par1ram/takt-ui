import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { ChatComposer } from "../../components/motion/chat-composer";

afterEach(cleanup);

test("a failed send marks the field invalid and keeps the controlled value", async () => {
  const changed = mock();
  const send = mock(() => Promise.reject(new Error("offline")));
  const view = render(
    <ChatComposer value="черновик" onChange={changed} onSend={send} />,
  );
  const input = screen.getByRole("textbox", { name: "Написать сообщение" });
  expect(input.value).toBe("черновик");
  expect(input.getAttribute("aria-invalid")).toBeNull();
  fireEvent.change(input, { target: { value: "ещё" } });
  expect(changed.mock.calls).toEqual([["ещё"]]);
  expect(input.value).toBe("черновик");
  view.rerender(
    <ChatComposer value="ещё" onChange={changed} onSend={send} />,
  );
  await act(async () => {
    fireEvent.submit(input.form);
  });
  expect(send.mock.calls).toEqual([["ещё"]]);
  expect(input.value).toBe("ещё");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(input.getAttribute("aria-errormessage")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain("Ошибка");
  fireEvent.change(input, { target: { value: "повтор" } });
  expect(input.getAttribute("aria-invalid")).toBeNull();
});

test("sent is announced only after onSend resolves and a blank draft stays put", async () => {
  let resolve = () => {};
  const send = mock(() => new Promise((done) => {
    resolve = done;
  }));
  render(<ChatComposer onSend={send} />);
  const input = screen.getByRole("textbox", { name: "Написать сообщение" });
  const submit = screen.getByRole("button", { name: "Отправить сообщение" });
  expect(submit.disabled).toBe(true);
  fireEvent.submit(input.form);
  expect(send).not.toHaveBeenCalled();
  expect(screen.getByRole("status").textContent).toContain("Shift + Enter");
  fireEvent.change(input, { target: { value: "привет" } });
  fireEvent.submit(input.form);
  expect(screen.getByRole("status").textContent).toContain("Отправка");
  expect(screen.getByRole("status").textContent).not.toContain("Отправлено");
  expect(input.value).toBe("привет");
  await act(async () => resolve());
  expect(screen.getByRole("status").textContent).toContain("Отправлено");
  expect(input.value).toBe("");
  expect(submit.className).toContain("motion-safe:active:scale-90");
});
