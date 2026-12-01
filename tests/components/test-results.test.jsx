import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { TestResults } from "../../components/motion/test-results";

afterEach(cleanup);

test("expected and actual booleans use Russian labels", () => {
  render(<TestResults />);
  const details = document.querySelector("dl");
  expect(details.textContent).toContain("да");
  expect(details.textContent).toContain("нет");
  expect(details.textContent.includes("true")).toBe(false);
  expect(details.textContent.includes("false")).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: /UI-7/ }));
  expect(document.querySelector("dl").textContent.includes("нет")).toBe(false);
});

test("a controlled row stays selected, and a new list clears the local choice", () => {
  const changed = mock();
  const first = [
    { input: "UI-7", expected: true, actual: false },
    { input: "UI-42", expected: true, actual: true },
  ];
  const view = render(<TestResults results={first} value={0} onChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: /UI-42/ }));
  expect(changed.mock.calls).toEqual([[1]]);
  expect(screen.getByRole("button", { name: /UI-7/ }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(<TestResults results={first} value={1} onChange={changed} />);
  expect(screen.getByRole("button", { name: /UI-42/ }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(
    <TestResults
      results={[{ input: "UI-X", expected: false, actual: false }]}
    />,
  );
  expect(screen.getByRole("button", { name: /UI-X/ }).getAttribute("aria-pressed")).toBe("true");
  expect(document.querySelector("code").textContent).toContain("UI-X");
});

test("an empty result list keeps its empty state", () => {
  render(<TestResults results={[]} />);
  expect(screen.getByText("Проверок пока нет")).toBeTruthy();
  expect(document.querySelector("dl")).toBeNull();
});
