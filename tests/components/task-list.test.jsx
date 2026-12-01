import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { TaskList } from "../../components/motion/task-list";

afterEach(cleanup);

test("tasks with the same label toggle by id, and value restores that id", () => {
  const changed = mock();
  const tasks = [
    { id: "a", label: "Lint" },
    { id: "b", label: "Lint" },
  ];
  const view = render(<TaskList tasks={tasks} value={["b"]} onChange={changed} />);
  const [first, second] = screen.getAllByRole("button", { name: "Lint" });
  expect(first.getAttribute("aria-pressed")).toBe("false");
  expect(second.getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(first);
  expect(changed.mock.calls).toEqual([[["b", "a"]]]);
  expect(first.getAttribute("aria-pressed")).toBe("false");
  view.rerender(<TaskList tasks={tasks} value={["b", "a"]} onChange={changed} />);
  expect(first.getAttribute("aria-pressed")).toBe("true");
  expect(second.getAttribute("aria-pressed")).toBe("true");
});

test("a new list clears local checks, and an empty list announces itself", () => {
  const view = render(<TaskList tasks={["а", "б"]} />);
  fireEvent.click(screen.getAllByRole("button")[0]);
  expect(screen.getAllByRole("button")[0].getAttribute("aria-pressed")).toBe("true");
  view.rerender(<TaskList tasks={["в"]} />);
  expect(screen.getByRole("button", { name: "в" }).getAttribute("aria-pressed")).toBe("false");
  view.rerender(<TaskList tasks={[]} />);
  expect(screen.getByText("Задач нет")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

test("defaultValue checks a saved id while string tasks stay addressable by position", () => {
  render(<TaskList defaultValue={["1"]} />);
  const buttons = screen.getAllByRole("button");
  expect(buttons[1].getAttribute("aria-pressed")).toBe("true");
  expect(buttons[0].getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(buttons[0]);
  expect(buttons[0].getAttribute("aria-pressed")).toBe("true");
});
