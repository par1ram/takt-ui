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
