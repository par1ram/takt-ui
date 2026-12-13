import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
import { useState } from "react";
import { ChatComposer } from "../../components/motion/chat-composer";
import { CodeExercise } from "../../components/motion/code-exercise";
import { CourseMessenger } from "../../components/motion/course-messenger";
import { MessageThread } from "../../components/motion/message-thread";
import { PromptBox } from "../../components/motion/prompt-box";
import { ReceiptPrinter } from "../../components/motion/receipt-printer";

const { act, cleanup, fireEvent, render, screen } =
  await import("@testing-library/react/pure");
afterEach(cleanup);

const parent = {
  id: "a",
  author: "Ben",
  initials: "B",
  time: "08:00",
  text: "Ветка A",
};
const input = () => screen.getByRole("textbox");

async function submit(text) {
  if (text !== undefined)
    fireEvent.change(input(), { target: { value: text } });
  await act(async () => {
    fireEvent.submit(input().form);
  });
}

test("a demo receipt cannot be printed as a live receipt when the handler arrives", async () => {
  const order = { id: "r1", description: "Test", amount: 1, currency: "EUR" };
  const pay = mock(async () => ({ orderId: "LIVE-1" }));
  const view = render(<ReceiptPrinter order={order} />);
  fireEvent.click(screen.getByRole("button", { name: /Оплатить/ }));
  expect(screen.getByText("Демо").textContent).toBe("Демо");
  view.rerender(<ReceiptPrinter order={order} onPay={pay} />);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 60));
  });
  expect(pay).toHaveBeenCalledTimes(0);
  expect(document.body.textContent).not.toContain("DEMO-024");
  expect(screen.getByRole("button", { name: /Оплатить/ }).disabled).toBe(false);
});

test("a delayed local reply to A cannot appear in B", async () => {
  const request = Promise.withResolvers();
  const onReply = () => request.promise;
  const view = render(<MessageThread parent={parent} onReply={onReply} />);
  await submit("Ответ из A");
  const next = { ...parent, id: "b", text: "Ветка B" };
  view.rerender(<MessageThread parent={next} onReply={onReply} />);
  await act(async () => {
    request.resolve();
  });
  const log = screen.getByRole("log").textContent;
  expect(log).toContain("Ветка B");
  expect(log).not.toContain("Ответ из A");
});

test("a controlled reply arriving after acknowledgement clears the failure state", async () => {
  const onReply = mock(async () => {});
  const view = render(
    <MessageThread parent={parent} replies={[]} onReply={onReply} />,
  );
  await submit("Принято");
  const reply = { ...parent, id: "r1", text: "Принято" };
  view.rerender(
    <MessageThread parent={parent} replies={[reply]} onReply={onReply} />,
  );
  expect(onReply).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("log").textContent).toContain("Принято");
  expect(document.body.textContent).not.toContain("Ошибка отправки");
  expect(input().value).toBe("");
});

test("messages supplied without a writer never give a false sent status", async () => {
  render(<CourseMessenger messages={{ studio: [] }} />);
  const field = screen.queryByRole("textbox");
  if (!field || field.disabled || field.readOnly) return;
  await submit("Важное сообщение");
  expect(document.body.textContent).not.toContain("Отправлено");
  expect(input().value).toBe("Важное сообщение");
});

for (const Component of [ChatComposer, PromptBox]) {
  test(
    Component.name + " preserves a newer externally supplied draft",
    async () => {
      const pending = Promise.withResolvers();
      function Host() {
        const [value, setValue] = useState("A");
        return (
          <>
            <button type="button" onClick={() => setValue("B")}>
              Другой черновик
            </button>
            <Component
              value={value}
              onChange={setValue}
              onSend={() => pending.promise}
            />
          </>
        );
      }
      render(<Host />);
      await submit();
      expect(input().readOnly).toBe(true);
      fireEvent.click(screen.getByText("Другой черновик"));
      expect(input().value).toBe("B");
      await act(async () => {
        pending.resolve();
      });
      expect(input().value).toBe("B");
    },
  );
}

test("the result for an old lesson is not shown when the cases are reused", async () => {
  const request = Promise.withResolvers();
  const tests = [{ input: "A", expected: true }];
  const run = mock(() => request.promise);
  const props = { tests, onExecute: run };
  const view = render(
    <CodeExercise title="Урок A" draftKey="a" initialSource="^A$" {...props} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Проверить решение" }));
  expect(run.mock.calls[0][0]).toBe("^A$");
  view.rerender(
    <CodeExercise title="Урок B" draftKey="b" initialSource="^B$" {...props} />,
  );
  await act(async () => {
    request.resolve([true]);
  });
  expect(document.querySelector("textarea").value).toBe("^B$");
  expect(document.querySelector("output")?.textContent).not.toBe("1 / 1");
});

test("returning to the same parent does not revive an earlier submission or sample posts", async () => {
  const request = Promise.withResolvers();
  const onReply = () => request.promise;
  const view = render(<MessageThread parent={parent} onReply={onReply} />);
  expect(screen.getByRole("log").textContent).not.toContain("Лев Ким");
  await submit("Старая отправка");
  view.rerender(
    <MessageThread parent={{ ...parent, id: "b" }} onReply={onReply} />,
  );
  view.rerender(<MessageThread parent={parent} onReply={onReply} />);
  fireEvent.change(input(), { target: { value: "Сейчас" } });
  await act(async () => request.resolve());
  expect(input().value).toBe("Сейчас");
  expect(screen.getByRole("log").textContent).not.toContain("Старая отправка");
});

test("a delayed reply waits for the acknowledged ID even when someone posts identical text", async () => {
  const onReply = mock(async () => ({ id: "mine" }));
  const thread = (replies) => (
    <MessageThread parent={parent} replies={replies} onReply={onReply} />
  );
  const view = render(thread([]));
  await submit("Да");
  const other = { ...parent, id: "other", text: "Да" };
  view.rerender(thread([other]));
  expect(input().readOnly).toBe(true);
  await submit();
  expect(onReply).toHaveBeenCalledTimes(1);
  view.rerender(thread([other, { ...parent, id: "mine", text: "Да!" }]));
  expect(input().readOnly).toBe(false);
  expect(input().value).toBe("");
  expect(document.body.textContent).not.toContain("Ошибка отправки");
});

test("an external conversation without writers keeps threads and reactions read-only", () => {
  const post = {
    ...parent,
    replies: [{ ...parent, id: "second" }],
    reactions: [{ emoji: "👏", label: "Отлично", count: 1, mine: false }],
  };
  render(<CourseMessenger messages={{ studio: [post] }} />);
  expect(screen.getByRole("button", { name: /Отлично/ }).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: /Ответы/ }));
  expect(screen.queryAllByRole("textbox").length).toBe(0);
});

for (const Component of [ChatComposer, PromptBox]) {
  test(
    Component.name +
      " ignores a superseded request even for identical draft text",
    async () => {
      const first = Promise.withResolvers();
      const second = Promise.withResolvers();
      const send = mock(() => first.promise)
        .mockImplementationOnce(() => first.promise)
        .mockImplementationOnce(() => second.promise);
      const change = mock();
      const draft = (key) => (
        <Component draftKey={key} value="A" onSend={send} onChange={change} />
      );
      const view = render(draft("a"));
      await submit();
      view.rerender(draft("b"));
      view.rerender(draft("a"));
      await submit();
      await act(async () => first.resolve());
      expect(change).toHaveBeenCalledTimes(0);
      expect(input().readOnly).toBe(true);
      await act(async () => second.resolve());
      expect(change.mock.calls).toEqual([[""]]);
    },
  );
}

test("a new controlled source cancels an active run even if a runner ignores abort", async () => {
  const result = Promise.withResolvers();
  const run = mock(() => result.promise);
  const view = render(
    <CodeExercise draftKey="same" value="x" onExecute={run} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Проверить решение" }));
  view.rerender(<CodeExercise draftKey="same" value="y" onExecute={run} />);
  expect(run.mock.calls[0][2].aborted).toBe(true);
  await act(async () => result.reject(new Error("Late error")));
  expect(document.body.textContent).not.toContain("Late error");
  expect(document.querySelector("textarea").value).toBe("y");
});

test("loading and incomplete live adapters cannot create demo receipts", async () => {
  const order = { id: "r1", description: "Test", amount: 1, currency: "EUR" };
  const pending = Promise.withResolvers();
  const pay = mock(() => pending.promise);
  const view = render(<ReceiptPrinter order={order} mode="loading" />);
  expect(screen.getByRole("button").disabled).toBe(true);
  view.rerender(<ReceiptPrinter order={order} mode="live" />);
  expect(screen.getByRole("button").disabled).toBe(true);
  view.rerender(<ReceiptPrinter order={order} mode="live" onPay={pay} />);
  fireEvent.click(screen.getByRole("button", { name: /Оплатить/ }));
  view.rerender(<ReceiptPrinter order={order} mode="demo" />);
  expect(pay.mock.calls[0][1].aborted).toBe(true);
  await act(async () => pending.resolve({ orderId: "LATE" }));
  expect(document.body.textContent).not.toContain("LATE");
  expect(screen.getByRole("button", { name: /Оплатить/ }).disabled).toBe(false);
});
