import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { UndoButton } from "../../components/motion/undo-button";

afterEach(cleanup);

test("controlled removed keeps the restore button mounted", () => {
  const changed = mock();
  const view = render(
    <UndoButton label="Черновик" removed={false} onChange={changed} />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Удалить/ }));
  expect(changed.mock.calls).toEqual([[true]]);
  expect(screen.getByRole("button", { name: /Удалить/ })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain("Черновик");
  view.rerender(<UndoButton label="Черновик" removed onChange={changed} />);
  expect(screen.getByRole("status").textContent).toContain("Запись удалена");
  expect(screen.getByRole("button", { name: /Вернуть/ })).toBeTruthy();
});

test("a returned promise does not mark the row deleted until it resolves", async () => {
  const pending = Promise.withResolvers();
  const changed = mock(() => pending.promise);
  render(<UndoButton label="Черновик" onChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: /Удалить/ }));
  expect(screen.getByRole("status").textContent).toContain("Черновик");
  expect(screen.queryByText("Запись удалена")).toBeNull();
  expect(screen.getByRole("button", { name: /Удалить/ }).disabled).toBe(true);
  await act(async () => pending.resolve());
  expect(screen.getByRole("status").textContent).toContain("Запись удалена");
  expect(screen.getByRole("button", { name: /Вернуть/ })).toBeTruthy();
});

test("a rejected delete stays on the row and shows the error", async () => {
  const pending = Promise.withResolvers();
  const changed = mock(() => pending.promise);
  render(<UndoButton label="Черновик" onChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: /Удалить/ }));
  await act(async () => pending.reject(new Error("no")));
  expect(screen.getByRole("status").textContent).toContain(
    "Не удалось выполнить",
  );
  expect(screen.queryByText("Запись удалена")).toBeNull();
  expect(screen.getByRole("button", { name: /Удалить/ })).toBeTruthy();
});

test("a local undo button removes and restores the same row", () => {
  const changed = mock();
  render(<UndoButton label="Черновик" onChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: /Удалить/ }));
  expect(screen.getByRole("status").textContent).toContain("Запись удалена");
  fireEvent.click(screen.getByRole("button", { name: /Вернуть/ }));
  expect(screen.getByRole("status").textContent).toContain("Черновик");
  expect(changed.mock.calls).toEqual([[true], [false]]);
});
