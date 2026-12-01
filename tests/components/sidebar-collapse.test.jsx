import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { SidebarCollapse } from "../../components/motion/sidebar-collapse";

afterEach(cleanup);

test("custom section titles do not show the studio files", () => {
  render(<SidebarCollapse items={["Проекты", "Команда"]} />);
  expect(screen.queryByText("Сетка макета")).toBeNull();
  expect(screen.queryByText("Компоненты")).toBeNull();
  expect(screen.queryByText("Референсы")).toBeNull();
  expect(screen.queryByText("Типографика")).toBeNull();
  expect(screen.getByText("Нет файлов")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Команда" }));
  expect(screen.getByText("Команда", { selector: "h4" }).textContent).toBe("Команда");
  expect(screen.queryByText("Сетка макета")).toBeNull();
});

test("a section renders only its own files", () => {
  const select = mock();
  render(
    <SidebarCollapse
      onSelect={select}
      sections={[
        { id: "projects", label: "Проекты", items: ["Альфа"] },
        { id: "team", label: "Команда", items: ["Бета"] },
      ]}
    />,
  );
  expect(screen.getByText("Альфа")).toBeTruthy();
  expect(screen.queryByText("Бета")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Команда" }));
  expect(select.mock.calls).toEqual([[1]]);
  expect(screen.getByText("Бета")).toBeTruthy();
  expect(screen.queryByText("Альфа")).toBeNull();
  expect(screen.queryByText("Сетка макета")).toBeNull();
});
