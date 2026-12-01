import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import {
  MessageReactions,
  toggleReaction,
} from "../../components/motion/message-reactions";

afterEach(cleanup);

test("a local reaction toggles itself and an empty list says so", () => {
  const { rerender } = render(<MessageReactions />);
  const applause = screen.getByRole("button", { name: "Аплодисменты, 3" });
  expect(applause.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(applause);
  const next = screen.getByRole("button", { name: "Аплодисменты, 4" });
  expect(next.getAttribute("aria-pressed")).toBe("true");
  rerender(<MessageReactions reactions={[]} />);
  expect(screen.getByRole("status").textContent).toBe("Реакций нет");
});

test("a controlled list reports the emoji and keeps the count the parent passed", () => {
  const toggled = mock();
  const reactions = [
    { emoji: "👏", label: "Аплодисменты", count: 2, mine: true },
  ];
  render(<MessageReactions reactions={reactions} onToggle={toggled} />);
  fireEvent.click(screen.getByRole("button", { name: "Аплодисменты, 2" }));
  expect(toggled).toHaveBeenCalledWith("👏");
  expect(screen.getByRole("button", { name: "Аплодисменты, 2" }).getAttribute("aria-pressed")).toBe("true");
  expect(toggleReaction(reactions, "👏")).toEqual([
    { emoji: "👏", label: "Аплодисменты", count: 1, mine: false },
  ]);
});
