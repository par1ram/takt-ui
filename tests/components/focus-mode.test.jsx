import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { FocusMode } from "../../components/motion/focus-mode";

afterEach(cleanup);

const notifications = [
  { title: "Раз", body: "один", time: "1", icon: <i data-testid="icon-1" /> },
  { title: "Два", body: "два", time: "2", icon: <i data-testid="icon-2" /> },
  { title: "Три", body: "три", time: "3", icon: <i data-testid="icon-3" /> },
];

test("every notification keeps the icon supplied with it", () => {
  render(<FocusMode notifications={notifications} />);
  expect(screen.getByText("Раз")).toBeTruthy();
  expect(screen.getByText("Два")).toBeTruthy();
  expect(screen.getByText("Три")).toBeTruthy();
  expect(screen.getByTestId("icon-1")).toBeTruthy();
  expect(screen.getByTestId("icon-3")).toBeTruthy();
});

test("zero minutes does not start a one-second session", () => {
  const changed = mock();
  render(<FocusMode minutes={0} onChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Фокус" }));
  expect(changed).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Фокус" }).getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByRole("timer", { hidden: true }).textContent).toBe("0:00");
});

test("an empty stack stays focusable and keeps its status", () => {
  render(<FocusMode notifications={[]} />);
  const status = screen.getByRole("status");
  expect(status.textContent).toContain("Новых уведомлений нет");
  status.focus();
  expect(document.activeElement).toBe(status);
  expect(screen.getByRole("button", { name: "Фокус" }).getAttribute("aria-pressed")).toBe(
    "false",
  );
});

test("active stays off until the owner turns the session on", () => {
  const changed = mock();
  const view = render(<FocusMode minutes={25} active={false} onChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Фокус" }));
  expect(changed.mock.calls).toEqual([[true]]);
  expect(screen.getByRole("button", { name: "Фокус" }).getAttribute("aria-pressed")).toBe(
    "false",
  );
  view.rerender(<FocusMode minutes={25} active={true} onChange={changed} />);
  expect(screen.getByRole("button", { name: "Фокус" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  expect(screen.getByRole("timer").textContent).toBe("25:00");
});

test("a positive session reports its full duration", () => {
  const changed = mock();
  render(<FocusMode minutes={25} onChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Фокус" }));
  expect(changed.mock.calls).toEqual([[true]]);
  expect(screen.getByRole("timer").textContent).toBe("25:00");
  expect(screen.getByRole("button", { name: "Фокус" }).getAttribute("aria-pressed")).toBe("true");
});
