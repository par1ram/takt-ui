import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { RubberDock } from "../../components/motion/rubber-dock";

afterEach(cleanup);

const Icon = () => null;
const items = [
  { label: "Альфа", icon: Icon },
  { label: "Бета", icon: Icon },
];

function box() {
  return {
    x: 0, y: 0, top: 0, left: 0, right: 200, bottom: 44, width: 200, height: 44,
    toJSON() {
      return {};
    },
  };
}

test("the default dock has one slot for each built-in item", () => {
  render(<RubberDock />);
  expect(screen.getAllByRole("button")).toHaveLength(4);
});

test("slot count follows the array and the selected index stays controlled", () => {
  const select = mock();
  const view = render(<RubberDock items={items} value={0} onSelect={select} />);
  expect(screen.getAllByRole("button")).toHaveLength(2);
  const rail = screen.getByRole("group");
  rail.getBoundingClientRect = box;
  fireEvent.pointerDown(rail, { button: 0, isPrimary: true, pointerId: 1, clientX: 150, clientY: 10 });
  fireEvent.pointerUp(rail, { button: 0, isPrimary: true, pointerId: 1, clientX: 150, clientY: 10 });
  expect(select).toHaveBeenCalledWith(1);
  expect(screen.getByRole("button", { name: "Альфа" }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(<RubberDock items={items} value={1} onSelect={select} />);
  expect(screen.getByRole("button", { name: "Бета" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "Альфа" }), { detail: 0 });
  expect(select).toHaveBeenLastCalledWith(0);
  expect(screen.getByRole("button", { name: "Бета" }).getAttribute("aria-pressed")).toBe("true");
});
