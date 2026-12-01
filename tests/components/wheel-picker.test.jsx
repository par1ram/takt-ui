import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { WheelPicker } from "../../components/motion/wheel-picker";

afterEach(cleanup);

test("duplicate labels stay separate and focus follows the scroll", () => {
  render(
    <WheelPicker items={["08:00", "08:00", "09:00"]} label="Время" />,
  );
  const options = screen.getAllByRole("button");
  expect(options.map((node) => node.textContent)).toEqual([
    "08:00",
    "08:00",
    "09:00",
  ]);
  options[0].focus();
  fireEvent.keyDown(options[0], { key: "ArrowDown" });
  expect(options[1].getAttribute("aria-pressed")).toBe("true");
  expect(document.activeElement).toBe(options[1]);
  const group = screen.getByRole("group", { name: "Время" });
  group.scrollTop = 64;
  fireEvent.scroll(group);
  expect(options[2].getAttribute("aria-pressed")).toBe("true");
  expect(document.activeElement).toBe(options[2]);
  fireEvent.keyDown(options[2], { key: "Home" });
  expect(options[0].getAttribute("aria-pressed")).toBe("true");
  expect(document.activeElement).toBe(options[0]);
});

test("value waits for the owner and defaultIndex selects the start row", () => {
  const changed = mock();
  const view = render(
    <WheelPicker items={["A", "B", "C"]} defaultIndex={2} />,
  );
  expect(screen.getByRole("button", { name: "C" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  view.rerender(
    <WheelPicker items={["A", "B"]} value="A" onChange={changed} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "B" }));
  expect(changed.mock.calls).toEqual([["B"]]);
  expect(screen.getByRole("button", { name: "A" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  view.rerender(
    <WheelPicker items={["A", "B"]} value="B" onChange={changed} />,
  );
  expect(screen.getByRole("button", { name: "B" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
});

test("the same string can be selected twice when value stays equal", () => {
  render(<WheelPicker items={["A", "A"]} value="A" />);
  const [first, second] = screen.getAllByRole("button", { name: "A" });
  expect(first.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(second);
  expect(second.getAttribute("aria-pressed")).toBe("true");
  expect(first.getAttribute("aria-pressed")).toBe("false");
});

test("an empty list keeps a focusable announcement", () => {
  const view = render(<WheelPicker items={["08:00"]} />);
  const option = screen.getByRole("button", { name: "08:00" });
  option.focus();
  view.rerender(<WheelPicker items={[]} />);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Вариантов нет");
  expect(document.activeElement).toBe(status);
});
