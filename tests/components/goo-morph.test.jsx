import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
import { MotionGlobalConfig } from "motion-utils";

MotionGlobalConfig.skipAnimations = true;
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { GooMorph } from "../../components/motion/goo-morph";

afterEach(cleanup);

test("the button name describes the action and the word change is announced", () => {
  render(<GooMorph words={["Жидкость", "Форма"]} />);
  const button = screen.getByRole("button");
  expect(button.getAttribute("aria-label")).toBe("Сменить надпись: Жидкость");
  expect(button.getAttribute("aria-label")).not.toBe("Жидкость");
  const live = button.querySelector("[aria-live]");
  expect(live?.textContent).toBe("Жидкость");
  fireEvent.click(button);
  expect(button.getAttribute("aria-label")).toBe("Сменить надпись: Форма");
  expect(live?.textContent).toBe("Форма");
  expect(button.textContent).toContain("Форма");
});

test("an empty word list renders nothing", () => {
  const { container } = render(<GooMorph words={[]} />);
  expect(container.textContent).toBe("");
  expect(screen.queryByRole("button")).toBeNull();
});
