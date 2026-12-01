import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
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

test("a controlled word stays until the parent advances, and an empty list announces itself", () => {
  const changed = mock();
  const view = render(
    <GooMorph words={["Жидкость", "Форма"]} index={0} onIndexChange={changed} />,
  );
  fireEvent.click(screen.getByRole("button"));
  expect(changed.mock.calls).toEqual([[1]]);
  expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Сменить надпись: Жидкость");
  view.rerender(
    <GooMorph words={["Жидкость", "Форма"]} index={1} onIndexChange={changed} />,
  );
  expect(screen.getByRole("button").getAttribute("aria-label")).toBe("Сменить надпись: Форма");
  view.rerender(<GooMorph words={[]} />);
  expect(screen.getByRole("status").textContent).toBe("Надписей нет");
});
