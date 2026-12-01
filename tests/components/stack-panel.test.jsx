import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { StackPanel } from "../../components/motion/stack-panel";

afterEach(cleanup);

test("custom pages do not show the studio library and report the path", () => {
  const path = mock();
  render(
    <StackPanel
      title="Настройки"
      items={["API", "CLI"]}
      renderPanel={(name) => <p>{name}</p>}
      onPathChange={path}
    />,
  );
  expect(screen.queryByText("Коллекция Glass")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "API" }));
  expect(path.mock.calls.at(-1)[0]).toEqual(["item-0"]);
  expect(screen.getByRole("heading", { name: "API" })).toBeTruthy();
  expect(screen.getByText("API", { selector: "p" }).textContent).toBe("API");
});

test("a controlled path stays put until the owner applies it", () => {
  const path = mock();
  const view = render(<StackPanel path={[]} onPathChange={path} />);
  fireEvent.click(screen.getByRole("button", { name: /^Проекты/ }));
  expect(path.mock.calls.at(-1)[0]).toEqual(["projects"]);
  expect(screen.getByRole("heading", { name: "Библиотека" })).toBeTruthy();
  view.rerender(<StackPanel path={["projects"]} onPathChange={path} />);
  expect(screen.getByRole("heading", { name: "Проекты" })).toBeTruthy();
  expect(screen.getByRole("button", { name: /^Коллекция Glass/ })).toBeTruthy();
  const frame = document.querySelector("[data-stack-frame]");
  expect(frame.className).not.toContain("transition");
  expect(frame.getAttribute("style") ?? "").not.toContain("transition");
});

test("an empty page stays focusable and a new list returns to the root", () => {
  const view = render(<StackPanel pages={{}} root="missing" />);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Вариантов нет");
  status.closest("section").focus();
  expect(document.activeElement).toBe(status.closest("section"));
  view.rerender(<StackPanel items={["API"]} title="Настройки" />);
  fireEvent.click(screen.getByRole("button", { name: "API" }));
  expect(screen.getByRole("heading", { name: "API" })).toBeTruthy();
  view.rerender(<StackPanel items={["CLI"]} title="Настройки" />);
  expect(screen.getByRole("heading", { name: "Настройки" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "CLI" })).toBeTruthy();
});

test("a menu with no rows keeps the status and the back name", () => {
  render(<StackPanel items={[]} title="Настройки" />);
  expect(screen.getByRole("heading", { name: "Настройки" })).toBeTruthy();
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Вариантов нет");
  status.focus();
  expect(document.activeElement).toBe(status);
});
