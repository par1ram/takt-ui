import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { AskTutor } from "../../components/motion/ask-tutor";

afterEach(cleanup);

async function send(text) {
  const input = screen.getByRole("textbox", { name: "Запрос" });
  fireEvent.change(input, { target: { value: text } });
  await act(async () => {
    fireEvent.submit(input.form);
  });
}

test("an empty citation is not rendered and a removed source can come back", async () => {
  const asked = mock(async () => ({ text: "Готово", citation: {} }));
  render(<AskTutor context={["lesson.md", "pattern.regex"]} onAsk={asked} />);
  const source = screen.getByRole("button", { name: "pattern.regex" });
  expect(source.getAttribute("aria-label")).toBeNull();
  expect(source.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(source);
  expect(source.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(source);
  await send("Почему упало?");
  expect(asked.mock.calls[0][1]).toEqual(["lesson.md", "pattern.regex"]);
  expect(screen.getByText("Готово")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Повторения в шаблоне/ })).toBeNull();
});

test("cancel drops a late answer, and a new context restores every source", async () => {
  let finish = () => {};
  const asked = mock(
    (_question, _context, signal) =>
      new Promise((resolve, reject) => {
        finish = () => resolve({ text: "Поздно" });
        signal.addEventListener("abort", () =>
          reject(new DOMException("aborted", "AbortError")),
        );
      }),
  );
  const view = render(
    <AskTutor context={["lesson.md"]} onAsk={asked} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "lesson.md" }));
  expect(
    screen.getByRole("button", { name: "lesson.md" }).getAttribute("aria-pressed"),
  ).toBe("false");
  view.rerender(<AskTutor context={["pattern.regex"]} onAsk={asked} />);
  expect(
    screen.getByRole("button", { name: "pattern.regex" }).getAttribute("aria-pressed"),
  ).toBe("true");
  expect(screen.queryByRole("button", { name: /lesson.md/ })).toBeNull();
  const input = screen.getByRole("textbox", { name: "Запрос" });
  fireEvent.change(input, { target: { value: "Почему упало?" } });
  fireEvent.submit(input.form);
  expect(await screen.findByRole("button", { name: "Отмена" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
  await act(async () => {
    finish();
  });
  expect(screen.queryByText("Поздно")).toBeNull();
  expect(asked.mock.calls[0][2]).toBeInstanceOf(AbortSignal);
});

test("the demo answer about repetition still cites the lesson", async () => {
  render(<AskTutor />);
  fireEvent.click(screen.getByRole("button", { name: "Как работает повторение?" }));
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Отправить" }));
  });
  expect(
    screen.getByRole("button", { name: /Повторения в шаблоне/ }),
  ).toBeTruthy();
});

test("a new context drops the previous answer and a rejection stays empty", async () => {
  const asked = mock(async () => ({ text: "Готово" }));
  const view = render(<AskTutor context={["lesson.md"]} onAsk={asked} />);
  await send("Вопрос");
  expect(screen.getByText("Готово")).toBeTruthy();
  view.rerender(<AskTutor context={["pattern.regex"]} onAsk={asked} />);
  expect(screen.queryByText("Готово")).toBeNull();
  view.unmount();
  const rejected = mock(async () => {
    throw new Error("offline");
  });
  render(<AskTutor context={["lesson.md"]} onAsk={rejected} />);
  await send("Почему упало?");
  expect(screen.queryByText("Готово")).toBeNull();
  expect(screen.getByRole("alert").textContent).toContain("Не удалось отправить");
  expect(screen.getByRole("textbox", { name: "Запрос" })).toBeTruthy();
});

test("a late answer from the previous context is ignored", async () => {
  let finish = () => {};
  const asked = mock(
    () =>
      new Promise((resolve) => {
        finish = () => resolve({ text: "Старый" });
      }),
  );
  const view = render(<AskTutor context={["lesson.md"]} onAsk={asked} />);
  const input = screen.getByRole("textbox", { name: "Запрос" });
  fireEvent.change(input, { target: { value: "Вопрос" } });
  fireEvent.submit(input.form);
  view.rerender(<AskTutor context={["pattern.regex"]} onAsk={asked} />);
  await act(async () => {
    finish();
  });
  expect(screen.queryByText("Старый")).toBeNull();
});
