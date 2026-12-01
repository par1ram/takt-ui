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
