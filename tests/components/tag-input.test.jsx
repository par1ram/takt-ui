import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { TagInput } from "../../components/motion/tag-input";

afterEach(cleanup);

test("a duplicate tag is announced and the typed text stays in the field", () => {
  const changed = mock();
  render(<TagInput initial={["UI"]} onChange={changed} />);
  const input = screen.getByRole("textbox", { name: "Новая метка" });
  fireEvent.change(input, { target: { value: " ui " } });
  fireEvent.submit(input.form);
  expect(changed).not.toHaveBeenCalled();
  expect(input.value).toBe(" ui ");
  expect(screen.getByRole("button", { name: "Удалить UI" }).textContent).toContain("UI");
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

test("removing the last tag leaves the field, and a saved list clears a stale notice", () => {
  const changed = mock();
  const view = render(<TagInput defaultValue={["review"]} onChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Удалить review" }));
  expect(changed.mock.calls).toEqual([[[]]]);
  expect(screen.getByRole("textbox", { name: "Новая метка" })).toBeTruthy();
  const owned = mock();
  view.rerender(<TagInput value={["design"]} onChange={owned} />);
  const input = screen.getByRole("textbox", { name: "Новая метка" });
  fireEvent.change(input, { target: { value: "design" } });
  fireEvent.submit(input.form);
  expect(screen.getByRole("status").textContent).toContain("уже есть");
  view.rerender(<TagInput value={["design", "later"]} onChange={owned} />);
  expect(screen.queryByRole("status")).toBeNull();
});
