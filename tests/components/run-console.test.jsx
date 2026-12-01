import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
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

test("an error without onErrorLocation does not invent a location button", () => {
  render(<RunConsole state={{ phase: "error", output: "line 4" }} />);
  expect(screen.queryByRole("button", { name: "К строке с ошибкой" })).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("Ошибка");
});
