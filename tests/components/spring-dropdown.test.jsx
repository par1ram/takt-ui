import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { SpringDropdown } from "../../components/motion/spring-dropdown";

afterEach(cleanup);

const options = ["В работе", "На проверке", "Готово"];

test("the field has a name, arrows move, and an outside press closes it", () => {
  const select = mock();
  render(
    <SpringDropdown label="Формат" options={options} defaultValue="На проверке" onSelect={select} />,
  );
  const trigger = screen.getByRole("button", { name: "Формат На проверке" });
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  expect(document.activeElement?.getAttribute("aria-pressed")).toBe("true");
  fireEvent.keyDown(document.activeElement, { key: "ArrowDown" });
  expect(document.activeElement?.textContent).toContain("Готово");
  const done = screen.getByRole("button", { name: "Готово" });
  fireEvent.click(done);
  expect(select.mock.calls).toEqual([["Готово"]]);
  expect(screen.getByRole("button", { name: "Формат Готово" }).getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(screen.getByRole("button", { name: "Формат Готово" }));
  fireEvent.pointerDown(document.body);
  expect(screen.getByRole("button", { name: "Формат Готово" }).getAttribute("aria-expanded")).toBe("false");
});

test("a controlled dropdown keeps value until the owner changes it", () => {
  const select = mock();
  const view = render(
    <SpringDropdown label="Статус" options={options} value="Готово" onSelect={select} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Статус Готово" }));
  fireEvent.click(screen.getByRole("button", { name: "В работе" }));
  expect(select.mock.calls).toEqual([["В работе"]]);
  expect(screen.getByRole("button", { name: "Статус Готово" })).toBeTruthy();
  view.rerender(
    <SpringDropdown label="Статус" options={options} value="В работе" onSelect={select} />,
  );
  expect(screen.getByRole("button", { name: "Статус В работе" }).getAttribute("aria-expanded")).toBe("false");
});
