import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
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

test("an empty result list keeps its empty state", () => {
  render(<TestResults results={[]} />);
  expect(screen.getByText("Проверок пока нет")).toBeTruthy();
  expect(document.querySelector("dl")).toBeNull();
});
