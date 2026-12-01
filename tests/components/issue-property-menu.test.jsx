import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { IssueProperty } from "../../components/motion/issue-property-menu";

afterEach(cleanup);

const issue = {
  id: "A",
  title: "Good",
  status: "backlog",
  priority: "low",
  points: 1,
};

test("className and disabled reach the menu button", () => {
  render(
    <IssueProperty
      issue={issue}
      field="status"
      className="from-host"
      disabled
      onChange={() => {}}
    />,
  );
  const button = screen.getByRole("button", { name: /Очередь/ });
  expect(button.className).toContain("from-host");
  expect(button.disabled).toBe(true);
  expect(button.getAttribute("aria-label")).toContain("Очередь");
});

test("an empty id does not open the menu", () => {
  render(
    <IssueProperty
      issue={{ ...issue, id: " " }}
      field="priority"
      onChange={() => {}}
    />,
  );
  const button = screen.getByRole("button", { name: /Низкий/ });
  expect(button.disabled).toBe(true);
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
  expect(screen.queryAllByRole("menuitemradio")).toHaveLength(0);
});

test("choosing a status reports that status", () => {
  const changed = mock();
  render(<IssueProperty issue={issue} field="status" onChange={changed} />);
  const button = screen.getByRole("button", { name: /Очередь/ });
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false });
  const option = screen.getByRole("menuitemradio", { name: "В работе" });
  const group = option.closest("[role='group']");
  const label = document.getElementById(group.getAttribute("aria-labelledby"));
  expect(label.textContent).toBe("Статус");
  fireEvent.click(option);
  expect(changed.mock.calls).toEqual([["active"]]);
});
