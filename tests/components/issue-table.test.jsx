import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { IssueTable } from "../../components/motion/issue-table";

afterEach(cleanup);

const row = (id, title, priority) => ({
  id,
  title,
  status: "active",
  priority,
  points: 1,
});

test("invalid tracker rows do not crash the table and sort still toggles", () => {
  render(
    <IssueTable
      defaultIssues={[
        row("A", "High", "high"),
        row("B", "Low", "low"),
        { ...row("A", "Copy", "low"), status: "done" },
        { ...row("C", "Broken", "low"), status: "later" },
      ]}
    />,
  );
  expect(screen.getByText("High")).toBeTruthy();
  expect(screen.queryByText("Copy")).toBeNull();
  expect(screen.queryByText("Broken")).toBeNull();
  const sorted = document.querySelector("[aria-sort]");
  expect(sorted?.getAttribute("aria-sort")).toBe("descending");
  fireEvent.click(screen.getByRole("button", { name: "Приоритет", exact: true }));
  expect(sorted?.getAttribute("aria-sort")).toBe("ascending");
  const titles = [...document.querySelectorAll("tbody tr")].map((item) =>
    item.textContent,
  );
  expect(titles[0]).toContain("Low");
  expect(titles[1]).toContain("High");
});

test("an empty table stays focusable and a removed row closes its editor", () => {
  const issues = [row("A", "High", "high")];
  const view = render(<IssueTable issues={issues} />);
  fireEvent.click(screen.getByRole("button", { name: "Переименовать High" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Задача" }), {
    target: { value: "Draft" },
  });
  view.rerender(<IssueTable issues={[]} />);
  expect(screen.queryByRole("textbox")).toBeNull();
  const empty = screen.getByRole("status");
  expect(empty.textContent).toContain("Пока нет задач");
  expect(empty.tabIndex).toBe(0);
  expect(document.activeElement).toBe(empty);
  view.rerender(<IssueTable issues={issues} />);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.getByRole("button", { name: "Переименовать High" })).toBeTruthy();
});

test("controlled issues and sort order wait for the host, and Escape does not write", () => {
  const issues = [row("A", "High", "high"), row("B", "Low", "low")];
  const changed = mock();
  const sorted = mock();
  const view = render(
    <IssueTable
      issues={issues}
      onIssuesChange={changed}
      sortOrder="descending"
      onSortOrderChange={sorted}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Переименовать High" }));
  let input = screen.getByRole("textbox", { name: "Задача" });
  fireEvent.change(input, { target: { value: "Next" } });
  fireEvent.keyDown(input, { key: "Escape" });
  expect(changed).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Переименовать High" })).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Переименовать High" }));
  input = screen.getByRole("textbox", { name: "Задача" });
  fireEvent.change(input, { target: { value: "Next" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(changed.mock.calls[0][0][0].title).toBe("Next");
  expect(screen.getByRole("button", { name: "Переименовать High" })).toBeTruthy();
  view.rerender(
    <IssueTable
      issues={changed.mock.calls[0][0]}
      onIssuesChange={changed}
      sortOrder="descending"
      onSortOrderChange={sorted}
    />,
  );
  expect(screen.getByRole("button", { name: "Переименовать Next" })).toBeTruthy();

  expect(document.querySelector("[aria-sort]")?.getAttribute("aria-sort")).toBe(
    "descending",
  );
  fireEvent.click(screen.getByRole("button", { name: "Приоритет", exact: true }));
  expect(sorted.mock.calls).toEqual([["ascending"]]);
  expect(document.querySelector("[aria-sort]")?.getAttribute("aria-sort")).toBe(
    "descending",
  );
  view.rerender(
    <IssueTable
      issues={changed.mock.calls[0][0]}
      onIssuesChange={changed}
      sortOrder="ascending"
      onSortOrderChange={sorted}
    />,
  );
  expect(document.querySelector("[aria-sort]")?.getAttribute("aria-sort")).toBe(
    "ascending",
  );
  const titles = [...document.querySelectorAll("tbody tr")].map((item) => item.textContent);
  expect(titles[0]).toContain("Low");
});
