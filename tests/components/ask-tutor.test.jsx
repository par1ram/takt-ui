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
  fireEvent.click(
    screen.getByRole("button", { name: "Убрать источник pattern.regex" }),
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Вернуть источник pattern.regex" }),
  );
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
  fireEvent.click(screen.getByRole("button", { name: "Убрать источник lesson.md" }));
  expect(screen.getByRole("button", { name: "Вернуть источник lesson.md" })).toBeTruthy();
  view.rerender(<AskTutor context={["pattern.regex"]} onAsk={asked} />);
  expect(screen.getByRole("button", { name: "Убрать источник pattern.regex" })).toBeTruthy();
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
