import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { PlanSwitch } from "../../components/motion/plan-switch";

afterEach(cleanup);

test("the period pill moves with a transform", () => {
  render(<PlanSwitch options={["Месяц", "Год"]} />);
  const pill = document.querySelector("[style*='translateX']");
  expect(pill.style.transform).toBe("translateX(0%)");
  expect(pill.style.left).toBe("");
  fireEvent.click(screen.getByRole("button", { name: "Год" }));
  expect(pill.style.transform).toBe("translateX(100%)");
});

test("a currency prop replaces the rouble sign and a length mismatch hides the price", () => {
  const change = mock();
  const view = render(
    <PlanSwitch
      options={["Месяц", "Год"]}
      prices={[{ monthly: 20, total: 20 }]}
      currency="€"
      onChange={change}
    />,
  );
  expect(screen.queryByText(/€|₽|\b20\b/)).toBeNull();
  view.rerender(
    <PlanSwitch
      options={["Месяц", "Месяц"]}
      prices={[
        { monthly: 20, total: 20 },
        { monthly: 15, total: 180 },
      ]}
      currency="€"
      onChange={change}
    />,
  );
  expect(screen.getByText("20 €")).toBeTruthy();
  expect(screen.queryByText(/₽/)).toBeNull();
  const periods = screen.getAllByRole("button", { name: "Месяц" });
  expect(periods).toHaveLength(2);
  fireEvent.click(periods[1]);
  expect(change.mock.calls).toEqual([[1]]);
  expect(screen.getByText("15 €")).toBeTruthy();
});

test("a controlled period stays until the parent updates, and an empty list announces itself", () => {
  const change = mock();
  const view = render(<PlanSwitch value={1} onChange={change} />);
  expect(screen.getByRole("button", { name: "Год" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "Месяц" }));
  expect(change.mock.calls).toEqual([[0]]);
  expect(screen.getByRole("button", { name: "Год" }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(<PlanSwitch value={0} onChange={change} />);
  expect(screen.getByRole("button", { name: "Месяц" }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(<PlanSwitch options={[]} />);
  expect(screen.getByRole("status").textContent).toBe("Периодов нет");
});
