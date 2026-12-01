import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { PredictOutput } from "../../components/motion/predict-output";

afterEach(cleanup);

test("checking an answer moves focus to the result", () => {
  const answer = mock();
  render(<PredictOutput options={["2", "3"]} answer="2" explanation="длина" onAnswer={answer} />);
  fireEvent.click(screen.getByRole("button", { name: "2" }));
  fireEvent.click(screen.getByRole("button", { name: "Сверить прогноз" }));
  expect(answer.mock.calls).toEqual([["2"]]);
  expect(document.activeElement).toBe(document.querySelector("[data-result]"));
  expect(screen.getByText("длина")).toBeTruthy();
});

test("changing the answer or the options clears the guess", () => {
  const view = render(<PredictOutput options={["2", "3"]} answer="2" />);
  fireEvent.click(screen.getByRole("button", { name: "2" }));
  expect(screen.getByRole("button", { name: "2" }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(<PredictOutput options={["2", "3"]} answer="2" />);
  expect(screen.getByRole("button", { name: "2" }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(<PredictOutput options={["8", "9"]} answer="9" />);
  expect(screen.getByRole("button", { name: "Сверить прогноз" }).disabled).toBe(true);
  expect(screen.queryByRole("button", { name: "2" })).toBeNull();
});

test("a wrong guess says the check failed and an empty list stays focusable", () => {
  render(<PredictOutput options={["2", "3"]} answer="2" explanation="длина" />);
  fireEvent.click(screen.getByRole("button", { name: "3" }));
  fireEvent.click(screen.getByRole("button", { name: "Сверить прогноз" }));
  const result = document.querySelector("[data-result]");
  expect(result?.textContent).toContain("Ошибка");
  expect(result?.textContent).toContain("Вывод программы");
  expect(result?.textContent).toContain("2");
  cleanup();
  render(<PredictOutput options={[]} />);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Вариантов нет");
  status.focus();
  expect(document.activeElement).toBe(status);
  expect(screen.queryByRole("button", { name: "Сверить прогноз" })).toBeNull();
});

test("the guess stays with the owner until the owner changes it", () => {
  const change = mock();
  const view = render(
    <PredictOutput options={["2", "3"]} answer="2" value="3" onChange={change} />,
  );
  expect(screen.getByRole("button", { name: "3" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "2" }));
  expect(change.mock.calls).toEqual([["2"]]);
  expect(screen.getByRole("button", { name: "3" }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(
    <PredictOutput options={["2", "3"]} answer="2" value="2" onChange={change} />,
  );
  expect(screen.getByRole("button", { name: "2" }).getAttribute("aria-pressed")).toBe("true");
});
