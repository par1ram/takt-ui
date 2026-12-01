import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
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

test("defaultStep restores a manual stage and an empty list renders nothing", () => {
  const view = render(
    <AgentSteps defaultStep={2} steps={["А", "Б", "В"]} />,
  );
  expect(screen.getByRole("listitem", { current: "step" }).textContent).toContain(
    "В",
  );
  expect(screen.getByRole("status").textContent).toContain("2");
  fireEvent.click(screen.getByRole("button", { name: "Следующий этап" }));
  expect(screen.getByRole("button", { name: "Заново" })).toBeTruthy();
  view.rerender(<AgentSteps steps={[]} />);
  expect(screen.queryByRole("list")).toBeNull();
});
