import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { DynamicMenu } from "../../components/motion/dynamic-menu";

afterEach(cleanup);

test("escape is swallowed only while the menu is open, and width is not transitioned", () => {
  const parent = mock();
  render(
    <div onKeyDown={parent}>
      <DynamicMenu />
    </div>,
  );
  const trigger = screen.getByRole("button", { name: /Меню/ });
  expect(trigger.parentElement.className).not.toContain("transition-[width]");
  fireEvent.keyDown(trigger, { key: "Escape" });
  expect(parent).toHaveBeenCalled();
  fireEvent.click(trigger);
  parent.mockClear();
  fireEvent.keyDown(screen.getByRole("button", { name: "Экспорт" }), { key: "Escape" });
  expect(parent).not.toHaveBeenCalled();
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
});

test("the back control uses its visible name, and an empty format list stays focusable", () => {
  const chosen = mock();
  const view = render(<DynamicMenu formats={["PNG", "PNG"]} onChoose={chosen} />);
  fireEvent.click(screen.getByRole("button", { name: "Меню" }));
  fireEvent.click(screen.getByRole("button", { name: "Экспорт" }));
  const back = screen.getByRole("button", { name: "Назад" });
  expect(back.textContent).toBe("Назад");
  expect(back.getAttribute("aria-label")).toBeNull();
  fireEvent.click(screen.getAllByRole("button", { name: "PNG" })[0]);
  expect(chosen.mock.calls).toEqual([["PNG"]]);
  expect(screen.getByRole("button", { name: "PNG" }).getAttribute("aria-expanded")).toBe("false");
  view.rerender(<DynamicMenu formats={[]} value="PNG" onChoose={chosen} />);
  expect(screen.getByRole("button", { name: "PNG" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "PNG" }));
  fireEvent.click(screen.getByRole("button", { name: "Экспорт" }));
  const status = screen.getByRole("status");
  expect(status.textContent).toContain("Нет пунктов");
  status.focus();
  expect(document.activeElement).toBe(status);
  expect(screen.getByRole("button", { name: "Назад" })).toBeTruthy();
});

test("a controlled view stays until the owner changes it", () => {
  const changed = mock();
  const view = render(<DynamicMenu view="root" onViewChange={changed} />);
  expect(screen.getByRole("button", { name: "Экспорт" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Меню" }));
  expect(changed.mock.calls).toEqual([["closed"]]);
  expect(screen.getByRole("button", { name: "Экспорт" })).toBeTruthy();
  view.rerender(<DynamicMenu view="closed" onViewChange={changed} />);
  expect(screen.queryByRole("button", { name: "Экспорт" })).toBeNull();
});
