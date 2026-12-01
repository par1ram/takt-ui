import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { PlanSwitch } from "../../components/motion/plan-switch";

afterEach(cleanup);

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
