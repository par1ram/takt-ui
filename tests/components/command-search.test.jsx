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
  await act(async () => {});
  expect(screen.getByRole("button", { name: /каталог/ })).toBeTruthy();
  expect(form.className).not.toMatch(/transition|layoutId/);
});

test("a search result is shown only after onSearch resolves", async () => {
  let resolve = () => {};
  let reject = () => {};
  const search = mock(
    () =>
      new Promise((done, fail) => {
        resolve = done;
        reject = fail;
      }),
  );
  const changed = mock();
  const view = render(
    <CommandSearch value="" onChange={changed} onSearch={search} />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Поиск/ }));
  const input = screen.getByRole("textbox", { name: "Найти в проекте" });
  fireEvent.submit(input.form);
  expect(search).not.toHaveBeenCalled();
  expect(screen.getByRole("textbox")).toBeTruthy();
  fireEvent.change(input, { target: { value: "каталог" } });
  expect(changed.mock.calls).toEqual([["каталог"]]);
  expect(input.value).toBe("");
  view.rerender(
    <CommandSearch value="каталог" onChange={changed} onSearch={search} />,
  );
  fireEvent.submit(screen.getByRole("textbox").form);
  expect(search.mock.calls).toEqual([["каталог"]]);
  expect(screen.queryByRole("button", { name: /каталог/ })).toBeNull();
  await act(async () => reject(new Error("offline")));
  expect(screen.getByRole("status").textContent).toContain("Ошибка");
  expect(screen.getByRole("textbox").value).toBe("каталог");
  fireEvent.submit(screen.getByRole("textbox").form);
  await act(async () => resolve());
  expect(screen.getByRole("button", { name: /каталог/ })).toBeTruthy();
});
