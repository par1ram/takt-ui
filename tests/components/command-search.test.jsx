import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { CommandSearch } from "../../components/motion/command-search";

afterEach(cleanup);

test("search does not spring the width and ignores Enter during composition", async () => {
  const search = mock();
  render(<CommandSearch onSearch={search} />);
  fireEvent.click(screen.getByRole("button", { name: /Поиск/ }));
  const form = screen.getByRole("search");
  const input = screen.getByRole("textbox", { name: "Найти в проекте" });
  expect(form.style.width).toBe("");
  expect(form.className).toContain("w-[264px]");
  expect(form.className).not.toContain("transition");
  fireEvent.change(input, { target: { value: "каталог" } });
  fireEvent.keyDown(input, { key: "Enter", isComposing: true });
  fireEvent.submit(form);
  expect(search).not.toHaveBeenCalled();
  fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });
  fireEvent.submit(form);
  expect(search).not.toHaveBeenCalled();
  await act(async () => {});
  fireEvent.submit(form);
  expect(search.mock.calls).toEqual([["каталог"]]);
});
