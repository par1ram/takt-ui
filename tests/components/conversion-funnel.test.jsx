import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { ConversionFunnel } from "../../components/motion/conversion-funnel";

afterEach(cleanup);

test("one invalid stage stays visible and does not reuse the empty-series message", () => {
  const select = mock();
  const { unmount } = render(<ConversionFunnel stages={[]} />);
  expect(screen.getByText("Нет данных по этапам")).toBeTruthy();
  unmount();
  render(
    <ConversionFunnel
      stages={[
        { id: "visit", label: "Визит", count: 10 },
        { id: "broken", label: "Слом", count: Number.NaN },
        { id: "pay", label: "Оплата", count: 4 },
      ]}
      onSelect={select}
    />,
  );
  expect(screen.queryByText("Нет данных по этапам")).toBeNull();
  expect(screen.getByRole("button", { name: /Визит/ })).toBeTruthy();
  expect(screen.getByRole("button", { name: /Оплата/ })).toBeTruthy();
  expect(screen.getByText("Нет наблюдения")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Слом/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Визит/ }));
  expect(select.mock.calls).toEqual([["visit"]]);
});

test("a controlled funnel reports selection without moving until value changes", () => {
  const select = mock();
  const view = render(
    <ConversionFunnel
      value="pay"
      onSelect={select}
      stages={[
        { id: "visit", label: "Визит", count: 10 },
        { id: "pay", label: "Оплата", count: 4 },
      ]}
    />,
  );
  expect(screen.getByRole("button", { name: /Оплата/ }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: /Визит/ }));
  expect(select.mock.calls).toEqual([["visit"]]);
  expect(screen.getByRole("button", { name: /Оплата/ }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(
    <ConversionFunnel
      value="visit"
      onSelect={select}
      stages={[
        { id: "visit", label: "Визит", count: 10 },
        { id: "pay", label: "Оплата", count: 4 },
      ]}
    />,
  );
  expect(screen.getByRole("button", { name: /Визит/ }).getAttribute("aria-pressed")).toBe("true");
});
