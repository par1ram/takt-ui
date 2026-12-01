import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { AgentSteps } from "../../components/motion/agent-steps";

afterEach(cleanup);

test("an external step does not spin and waits for the owner", () => {
  const stepped = mock();
  const steps = ["Читает", "Пишет"];
  const view = render(<AgentSteps step={0} steps={steps} onStep={stepped} />);
  expect(view.container.innerHTML).not.toContain("animate-spin");
  expect(screen.getByRole("listitem", { current: "step" }).textContent).toContain(
    "Читает",
  );
  fireEvent.click(screen.getByRole("button", { name: "Следующий этап" }));
  expect(stepped.mock.calls).toEqual([[1]]);
  expect(screen.getByRole("listitem", { current: "step" }).textContent).toContain(
    "Читает",
  );
  view.rerender(<AgentSteps step={1} steps={steps} onStep={stepped} />);
  expect(screen.getByRole("listitem", { current: "step" }).textContent).toContain(
    "Пишет",
  );
  expect(view.container.innerHTML).not.toContain("animate-spin");
});

test("defaultStep restores a manual stage and an empty list keeps the button", () => {
  const view = render(
    <AgentSteps defaultStep={2} steps={["А", "Б", "В"]} />,
  );
  expect(screen.getByRole("listitem", { current: "step" }).textContent).toContain(
    "В",
  );
  expect(screen.getByRole("status").textContent).toContain("2");
  fireEvent.click(screen.getByRole("button", { name: "Следующий этап" }));
  expect(screen.getByRole("button", { name: "Заново" })).toBeTruthy();
  const status = screen.getByRole("status");
  expect(status.getAttribute("aria-label")).toBeNull();
  expect(status.textContent).toContain("3");
  expect(status.textContent).toContain("/ 3");
  view.rerender(<AgentSteps steps={[]} />);
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.getByRole("button", { name: "Заново" })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain("0");
});

test("a new list resets the stage and a rejected step stays put", async () => {
  const stepped = mock(() => Promise.reject(new Error("stop")));
  const view = render(<AgentSteps steps={["А", "Б", "В"]} onStep={stepped} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Следующий этап" }));
  });
  expect(screen.getByRole("listitem", { current: "step" }).textContent).toContain("А");
  view.rerender(<AgentSteps steps={["Раз", "Два"]} />);
  expect(screen.getByRole("listitem", { current: "step" }).textContent).toContain("Раз");
  const button = screen.getByRole("button", { name: "Следующий этап" });
  button.focus();
  view.rerender(<AgentSteps steps={[]} />);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Заново" }));
});
