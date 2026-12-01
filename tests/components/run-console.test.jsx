import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { RunConsole } from "../../components/motion/run-console";

afterEach(cleanup);

test("a controlled error stays in place and onErrorLocation is called from it", () => {
  const locate = mock();
  const stop = mock();
  const view = render(
    <RunConsole state={{ phase: "error", output: "line 4" }} onErrorLocation={locate} onStop={stop} />,
  );
  expect(screen.getByRole("status").textContent).toContain("Ошибка");
  expect(screen.getByText("line 4")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Повторить пример" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "К строке с ошибкой" }));
  expect(locate).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("status").textContent).toContain("Ошибка");
  view.rerender(<RunConsole state={{ phase: "run", output: "line 4" }} onStop={stop} onErrorLocation={locate} />);
  expect(screen.queryByRole("button", { name: "К строке с ошибкой" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Остановить" }));
  expect(stop).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("status").textContent).toContain("Выполнение");
});

test("stop keeps focus on the same action and the sample output waits for the run", async () => {
  render(<RunConsole />);
  const run = screen.getByRole("button", { name: "Повторить пример" });
  run.focus();
  fireEvent.click(run);
  const stop = screen.getByRole("button", { name: "Остановить" });
  expect(document.activeElement).toBe(stop);
  expect(screen.getByRole("status").textContent).toContain("Компиляция");
  fireEvent.click(stop);
  expect(screen.getByRole("status").textContent).toContain("Остановлено");
  expect(screen.queryByText("UI-42")).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Повторить пример" }));
});

test("the sample output appears only after the run finishes", async () => {
  render(<RunConsole />);
  fireEvent.click(screen.getByRole("button", { name: "Повторить пример" }));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 500));
  });
  expect(screen.getByRole("status").textContent).toContain("Выполнение");
  expect(screen.queryByText(/UI-42/)).toBeNull();
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 500));
  });
  expect(screen.getByRole("status").textContent).toContain("Завершено");
  expect(screen.getByText(/UI-42/)).toBeTruthy();
});

test("an error without onErrorLocation does not invent a location button", () => {
  render(<RunConsole state={{ phase: "error", output: "line 4" }} />);
  expect(screen.queryByRole("button", { name: "К строке с ошибкой" })).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("Ошибка");
});
