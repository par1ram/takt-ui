import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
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
