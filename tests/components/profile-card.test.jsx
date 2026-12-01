import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");

window.matchMedia = () => ({
  matches: true,
  media: "",
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent() {
    return false;
  },
});

const { ProfileCard } = await import("../../components/motion/profile-card");

afterEach(cleanup);

test("followers and the follow flag come from props, and the button width is not animated", () => {
  const follow = mock();
  const view = render(<ProfileCard name="Аня" followers={3} following={false} onFollow={follow} />);
  expect(screen.getByText("3 подписчиков")).toBeTruthy();
  expect(screen.queryByText(/12489|12\s*489/)).toBeNull();
  const subscribe = screen.getByRole("button", { name: "Подписаться" });
  expect(subscribe.style.width).toBe("");
  fireEvent.click(subscribe);
  expect(follow.mock.calls).toEqual([[true]]);
  expect(subscribe.getAttribute("aria-pressed")).toBe("false");
  view.rerender(<ProfileCard name="Аня" followers={3} following onFollow={follow} />);
  expect(screen.getByRole("button", { name: "Вы подписаны" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByText("4 подписчиков")).toBeTruthy();
});

test("defaultFollowing starts on and a portrait replaces the built-in avatar", () => {
  render(<ProfileCard defaultFollowing followers={8} avatar="/people/a.png" />);
  expect(screen.getByRole("button", { name: "Вы подписаны" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByText("9 подписчиков")).toBeTruthy();
  expect(document.querySelector("img")?.getAttribute("src")).toBe("/people/a.png");
});

test("a message draft sends the name and text and keeps the text when sending fails", async () => {
  const pending = Promise.withResolvers();
  const send = mock(() => pending.promise);
  render(<ProfileCard name="Аня" defaultFollowing onMessage={send} />);
  fireEvent.click(screen.getByRole("button", { name: "Сообщение" }));
  const input = screen.getByRole("textbox", { name: "Черновик сообщения" });
  const submit = screen.getByRole("button", { name: "Отправить" });
  expect(submit.disabled).toBe(true);
  fireEvent.change(input, { target: { value: "   " } });
  expect(submit.disabled).toBe(true);
  fireEvent.change(input, { target: { value: "Привет" } });
  fireEvent.click(submit);
  expect(screen.getByRole("status").textContent).toContain("Отправка");
  expect(send.mock.calls).toEqual([["Аня", "Привет"]]);
  await act(async () => {
    pending.reject(new Error("offline"));
  });
  expect(input.value).toBe("Привет");
  expect(screen.getByRole("status").textContent).toContain("Не отправилось");
});
