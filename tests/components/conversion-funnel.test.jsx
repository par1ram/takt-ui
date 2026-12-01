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
  const hatch = document.querySelector("[data-loss]");
  expect(hatch).toBeTruthy();
  expect(hatch.style.left).toBe("");
  expect(hatch.style.width).toBe("");
  expect(hatch.style.top).toBe("");
  expect(hatch.style.height).toBe("");
});

test("an empty funnel stays focusable and a new stage list resets the local selection", () => {
  const view = render(
    <ConversionFunnel
      stages={[{ id: "visit", label: "Визит", count: 10 }]}
    />,
  );
  screen.getByRole("button", { name: /Визит/ }).focus();
  view.rerender(<ConversionFunnel stages={[]} />);
  const status = screen.getByText("Нет данных по этапам");
  expect(status.getAttribute("role")).toBe("status");
  expect(status.tabIndex).toBe(0);
  expect(document.activeElement).toBe(status);
  view.rerender(
    <ConversionFunnel
      stages={[
        { id: "broken", label: "Слом", count: Number.NaN },
      ]}
    />,
  );
  const invalid = screen.getByRole("status");
  expect(invalid.tabIndex).toBe(0);
  expect(invalid.textContent).toContain("Нет наблюдения");
  expect(screen.queryByText("Нет данных по этапам")).toBeNull();
});
