import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { SpringSwitch } from "../../components/motion/spring-switch";

afterEach(cleanup);

test("a disabled switch does not request a change", () => {
  const changed = mock();
  render(
    <SpringSwitch label="Alerts" disabled checked={false} onCheckedChange={changed} />,
  );
  const control = screen.getByRole("switch", { name: "Alerts" });
  fireEvent.click(control);
  expect(changed).not.toHaveBeenCalled();
  expect(control.getAttribute("aria-checked")).toBe("false");
});

test("a controlled switch keeps its visible name until the owner updates it", () => {
  const changed = mock();
  const view = render(
    <SpringSwitch label="Уведомления" checked onCheckedChange={changed} />,
  );
  const control = screen.getByRole("switch", { name: "Уведомления" });
  expect(control.textContent).toContain("Уведомления");
  expect(control.getAttribute("aria-label")).toBeNull();
  const mark = control.querySelector("i");
  expect(mark.style.transform).toBe("scaleX(0.67)");
  fireEvent.click(control);
  expect(changed.mock.calls).toEqual([[false]]);
  expect(control.getAttribute("aria-checked")).toBe("true");
  view.rerender(
    <SpringSwitch label="Уведомления" checked={false} onCheckedChange={changed} />,
  );
  expect(screen.getByRole("switch", { name: "Уведомления" }).getAttribute("aria-checked")).toBe("false");
  expect(screen.getByRole("switch").querySelector("i").style.transform).toBe("scaleX(1)");
});
