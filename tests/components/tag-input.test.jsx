import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { TagInput } from "../../components/motion/tag-input";

afterEach(cleanup);

test("a duplicate tag is announced and the existing tag stays", () => {
  const changed = mock();
  render(<TagInput initial={["UI"]} onChange={changed} />);
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: " ui " } });
  fireEvent.submit(input.form);
  expect(changed).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Удалить UI" })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain("уже есть");
});

test("value restores a saved list and ignores edits until the owner applies them", () => {
  const changed = mock();
  const view = render(<TagInput value={["design"]} onChange={changed} />);
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "review" } });
  fireEvent.submit(input.form);
  expect(changed.mock.calls).toEqual([[["design", "review"]]]);
  expect(screen.queryByRole("button", { name: "Удалить review" })).toBeNull();
  view.rerender(<TagInput value={["design", "review"]} onChange={changed} />);
  expect(screen.getByRole("button", { name: "Удалить review" })).toBeTruthy();
});

test("defaultValue starts from the saved tags", () => {
  render(<TagInput defaultValue={["review"]} />);
  expect(screen.getByRole("button", { name: "Удалить review" })).toBeTruthy();
});
