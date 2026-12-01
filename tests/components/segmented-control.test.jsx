import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { SegmentedControl } from "../../components/motion/segmented-control";

afterEach(cleanup);

test("arrows and defaultValue select a segment without leaving the group name", () => {
  const change = mock();
  render(
    <SegmentedControl
      label="Срок"
      options={["День", "Неделя", "Месяц"]}
      defaultValue="Неделя"
      onChange={change}
    />,
  );
  expect(screen.getByRole("group", { name: "Срок" })).toBeTruthy();
  const week = screen.getByRole("button", { name: "Неделя" });
  expect(week.getAttribute("aria-pressed")).toBe("true");
  week.focus();
  fireEvent.keyDown(week, { key: "ArrowRight" });
  const month = screen.getByRole("button", { name: "Месяц" });
  expect(month.getAttribute("aria-pressed")).toBe("true");
  expect(document.activeElement).toBe(month);
  expect(change.mock.calls).toEqual([[2]]);
  fireEvent.keyDown(month, { key: "Home" });
  expect(screen.getByRole("button", { name: "День" }).getAttribute("aria-pressed")).toBe("true");
});

test("a controlled segment waits for value", () => {
  const change = mock();
  const view = render(
    <SegmentedControl value="Месяц" options={["День", "Неделя", "Месяц"]} onChange={change} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "День" }));
  expect(change.mock.calls).toEqual([[0]]);
  expect(screen.getByRole("button", { name: "Месяц" }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(
    <SegmentedControl value="День" options={["День", "Неделя", "Месяц"]} onChange={change} />,
  );
  expect(screen.getByRole("button", { name: "День" }).getAttribute("aria-pressed")).toBe("true");
});

test("an empty list stays focusable and a removed option resets the choice", () => {
  const view = render(<SegmentedControl label="Период" options={["День"]} />);
  const day = screen.getByRole("button", { name: "День" });
  day.focus();
  const pill = document.querySelector("[data-indicator]");
  expect(pill.style.transform).toContain("translate");
  expect(pill.className).toContain("transition-transform");
  expect(pill.className).not.toContain("transition-all");
  view.rerender(<SegmentedControl label="Период" options={[]} />);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Вариантов нет");
  expect(document.activeElement).toBe(status);
  expect(screen.getByRole("group", { name: "Период" })).toBeTruthy();
  view.rerender(
    <SegmentedControl label="Период" options={["Неделя"]} defaultValue="Неделя" />,
  );
  expect(screen.getByRole("button", { name: "Неделя" }).getAttribute("aria-pressed")).toBe("true");
});

test("disabled segments do not change the pressed option", () => {
  const change = mock();
  render(
    <SegmentedControl
      label="Период"
      options={["День", "Неделя"]}
      disabled
      onChange={change}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Неделя" }));
  expect(change).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "День" }).getAttribute("aria-pressed")).toBe("true");
});
