import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { StepProgress } from "../../components/motion/step-progress";

afterEach(cleanup);

test("three steps read as 01 of 03, and a saved index can be restored", () => {
  const changed = mock();
  const steps = ["Черновик", "Проверка", "Готово"];
  const view = render(<StepProgress steps={steps} value={0} onChange={changed} />);
  const status = screen.getByRole("status");
  expect(status.textContent).toContain("Шаг 01 из 03");
  expect(status.textContent).not.toContain("из 02");
  fireEvent.click(screen.getByRole("button", { name: "Далее" }));
  expect(changed.mock.calls).toEqual([[1]]);
  expect(status.textContent).toContain("Шаг 01 из 03");
  view.rerender(<StepProgress steps={steps} value={2} onChange={changed} />);
  expect(status.textContent).toContain("Шаг 03 из 03");
  expect(screen.getByRole("button", { name: "03 Готово" }).getAttribute("aria-current")).toBe("step");
});

test("defaultValue opens a saved step, and an empty list announces itself", () => {
  const view = render(<StepProgress defaultValue={1} />);
  expect(screen.getByRole("status").textContent).toContain("Шаг 02 из 03");
  expect(screen.getByRole("button", { name: "02 Оформление" }).getAttribute("aria-current")).toBe("step");
  view.rerender(<StepProgress steps={[]} />);
  expect(screen.getByRole("status").textContent).toBe("Шагов нет");
  expect(screen.queryByRole("button")).toBeNull();
});
