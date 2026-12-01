import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { MorphTooltip } from "../../components/motion/morph-tooltip";

afterEach(cleanup);

test("one action fires onAction and does not also fire onClick", () => {
  const action = mock();
  const click = mock();
  render(<MorphTooltip onAction={action} onClick={click} />);
  fireEvent.click(screen.getByRole("button", { name: "В закладки" }));
  expect(action.mock.calls).toEqual([["bookmark"]]);
  expect(click).not.toHaveBeenCalled();
});

test("custom actions replace the built-in three", () => {
  const action = mock();
  render(
    <MorphTooltip
      actions={[{ id: "save", label: "Сохранить" }]}
      onAction={action}
      onClick={mock()}
    />,
  );
  expect(screen.getAllByRole("button")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Сохранить" }));
  expect(action.mock.calls).toEqual([["save"]]);
});

test("pressed waits for the owner and arrows move between actions", () => {
  const change = mock();
  const view = render(<MorphTooltip pressed={[]} onPressedChange={change} />);
  const bookmark = screen.getByRole("button", { name: "В закладки" });
  fireEvent.click(bookmark);
  expect(change.mock.calls[0][0]).toEqual(["bookmark"]);
  expect(bookmark.getAttribute("aria-pressed")).toBe("false");
  view.rerender(<MorphTooltip pressed={["bookmark"]} onPressedChange={change} />);
  expect(bookmark.getAttribute("aria-pressed")).toBe("true");
  bookmark.focus();
  fireEvent.keyDown(bookmark, { key: "ArrowRight" });
  const favorite = screen.getByRole("button", { name: "В избранное" });
  expect(document.activeElement).toBe(favorite);
  fireEvent.keyDown(favorite, { key: "Escape" });
  expect(screen.queryByRole("tooltip")).toBeNull();
});

test("a new action list clears a local press", () => {
  const view = render(<MorphTooltip />);
  fireEvent.click(screen.getByRole("button", { name: "В закладки" }));
  expect(
    screen.getByRole("button", { name: "В закладки" }).getAttribute("aria-pressed"),
  ).toBe("true");
  view.rerender(<MorphTooltip actions={[{ id: "save", label: "Сохранить" }]} />);
  expect(
    screen.getByRole("button", { name: "Сохранить" }).getAttribute("aria-pressed"),
  ).toBe("false");
});
