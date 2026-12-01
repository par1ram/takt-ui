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
});
