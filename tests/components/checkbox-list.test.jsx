import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { CheckboxList } from "../../components/motion/checkbox-list";

afterEach(cleanup);

const sharedLabel = [
  { id: "lint", label: "Проверка" },
  { id: "build", label: "Проверка" },
];

test("a controlled checklist keeps selection on the item id", () => {
  const changed = mock();
  const view = render(
    <CheckboxList items={sharedLabel} value={["lint"]} onChange={changed} />,
  );
  const boxes = screen.getAllByRole("checkbox", { name: "Проверка" });
  expect(boxes.map((box) => box.checked)).toEqual([true, false]);
  fireEvent.click(boxes[1]);
  expect(changed.mock.calls).toEqual([[["lint", "build"]]]);
  expect(boxes[1].checked).toBe(false);
  view.rerender(
    <CheckboxList items={sharedLabel} value={["build"]} onChange={changed} />,
  );
  expect(screen.getAllByRole("checkbox").map((box) => box.checked)).toEqual([
    false,
    true,
  ]);
});

test("defaultValue restores a saved checklist and string items still report their labels", () => {
  const changed = mock();
  render(
    <CheckboxList
      items={["Макет", "Прототип"]}
      defaultValue={["Прототип"]}
      onChange={changed}
    />,
  );
  const boxes = screen.getAllByRole("checkbox");
  expect(boxes.map((box) => box.checked)).toEqual([false, true]);
  fireEvent.click(screen.getByRole("checkbox", { name: "Макет" }));
  expect(changed.mock.calls).toEqual([[["Прототип", "Макет"]]]);
});

test("an empty checklist has no checkboxes", () => {
  render(<CheckboxList items={[]} />);
  expect(screen.getByText("Нет пунктов")).toBeTruthy();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(screen.getByText("0 / 0")).toBeTruthy();
});
