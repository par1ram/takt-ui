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
