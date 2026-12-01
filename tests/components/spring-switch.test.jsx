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
