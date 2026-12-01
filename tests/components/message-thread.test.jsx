import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { useState } from "react";
import { MessageThread, ownPost } from "../../components/motion/message-thread";

afterEach(cleanup);

const parent = {
  id: "root",
  author: "Sam",
  initials: "S",
  time: "10:00",
  text: "Исходное",
};

async function send(value) {
  fireEvent.change(screen.getByRole("textbox"), { target: { value } });
  await act(async () => {
    fireEvent.submit(screen.getByRole("textbox").form);
  });
}

test("a controlled reply that never lands is not announced as sent", async () => {
  const reply = mock();
  render(<MessageThread parent={parent} replies={[]} onReply={reply} />);
  await send("Привет");
  expect(reply.mock.calls).toEqual([["Привет"]]);
  expect(screen.queryByText("Отправлено")).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("Ошибка");
  expect(screen.getByRole("log", { name: "Ответы" })).toBeTruthy();
});

test("a reply that lands is announced and uses the author prop", async () => {
  const self = { author: "Аня", initials: "АН" };
  function Host() {
    const [replies, setReplies] = useState([]);
    return (
      <MessageThread
        parent={parent}
        replies={replies}
        self={self}
        onReply={(text) => {
          setReplies((current) => [...current, ownPost(text, self)]);
        }}
      />
    );
  }
  render(<Host />);
  await send("На месте");
  expect(screen.getByText("Отправлено")).toBeTruthy();
  expect(screen.getByText("Аня")).toBeTruthy();
  expect(screen.queryByText("Вы")).toBeNull();
});
