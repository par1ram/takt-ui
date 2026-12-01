import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { CyclePlanner } from "../../components/motion/cycle-planner";

afterEach(cleanup);

test("assigning a backlog issue fills the cycle and removing it restores the reserve", () => {
  render(<CyclePlanner />);
  expect(screen.getByRole("status").textContent).toContain("Резерв");
  expect(screen.getByRole("status").textContent).toContain("3 pt");
  fireEvent.click(screen.getByRole("button", { name: /Разбор ошибок/ }));
  expect(screen.getByRole("status").textContent).toBe("План заполнен");
  fireEvent.click(screen.getByRole("button", { name: /Разбор ошибок/ }));
  expect(screen.getByRole("status").textContent).toContain("Резерв");
  expect(screen.getByRole("status").textContent).toContain("3 pt");
});

test("an empty issue list says there is nothing to plan", () => {
  render(<CyclePlanner issues={[]} />);
  expect(screen.getByText("Нет задач для планирования")).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain("Резерв");
});
