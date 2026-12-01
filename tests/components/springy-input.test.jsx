import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { SpringyInput } from "../../components/motion/springy-input";

afterEach(cleanup);

test("the visible label names the field, and the placeholder stays a hint", () => {
  render(<SpringyInput />);
  const input = screen.getByRole("searchbox", { name: "Поиск" });
  expect(input.getAttribute("placeholder")).toBe("Поиск по проекту");
  expect(input.getAttribute("aria-label")).toBeNull();
  expect(screen.getByText("Поиск")).toBeTruthy();
});

test("submission waits for onSubmit before announcing success", async () => {
  const gate = Promise.withResolvers();
  const submit = mock(() => gate.promise);
  render(<SpringyInput onSubmit={submit} />);
  const input = screen.getByRole("searchbox");
  fireEvent.change(input, { target: { value: "  Команда  " } });
  fireEvent.submit(input.form);
  expect(submit.mock.calls).toEqual([["Команда"]]);
  expect(screen.getByRole("status").textContent).not.toContain("Запрос принят");
  expect(screen.getByRole("status").textContent).toContain("Ищем");
  await act(async () => {
    gate.resolve();
  });
  expect(screen.getByRole("status").textContent).toContain("Запрос принят");
});

test("a rejected search shows the error and keeps the query", async () => {
  const submit = mock(() => Promise.reject(new Error("offline")));
  render(<SpringyInput onSubmit={submit} />);
  const input = screen.getByRole("searchbox");
  fireEvent.change(input, { target: { value: "архив" } });
  await act(async () => {
    fireEvent.submit(input.form);
  });
  expect(screen.getByRole("alert").textContent).toContain("Не удалось выполнить запрос");
  expect(screen.queryByText("Запрос принят")).toBeNull();
  expect(input.value).toBe("архив");
});

test("a controlled query stays on value until the owner updates it", () => {
  const change = mock();
  const view = render(<SpringyInput value="alpha" onChange={change} />);
  const input = screen.getByRole("searchbox");
  fireEvent.change(input, { target: { value: "beta" } });
  expect(change.mock.calls).toEqual([["beta"]]);
  expect(input.value).toBe("alpha");
  view.rerender(<SpringyInput value="beta" onChange={change} />);
  expect(input.value).toBe("beta");
});
