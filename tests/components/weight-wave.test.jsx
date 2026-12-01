import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { WeightWave } from "../../components/motion/weight-wave";

afterEach(cleanup);

test("the word stays readable without a stand-in variable font", () => {
  render(<WeightWave text="Такт" />);
  const button = screen.getByRole("button", { name: "Такт" });
  expect(button.textContent).toBe("Такт");
  expect(button.innerHTML.toLowerCase()).not.toContain("font-family");
  const first = button.querySelector("span");
  const before = first?.getAttribute("style");
  fireEvent.keyDown(button, { key: "ArrowRight" });
  expect(first?.getAttribute("style")).not.toBe(before);
  expect(button.textContent).toBe("Такт");
});
