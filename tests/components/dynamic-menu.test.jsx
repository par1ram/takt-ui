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
