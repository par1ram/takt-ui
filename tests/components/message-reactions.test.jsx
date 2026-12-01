import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const animate = Element.prototype.animate;
Element.prototype.animate = function settledAnimate(...args) {
  const animation = animate.apply(this, args);
  animation.finished?.catch(() => {});
  return animation;
};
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
  expect(next.textContent).toContain("Аплодисменты, 4");
  rerender(<MessageReactions reactions={[]} />);
  const status = screen.getByRole("status");
  expect(status.textContent).toBe("Реакций нет");
  expect(status.tabIndex).toBe(0);
});

test("removing the last reaction keeps focus", () => {
  let reactions = [
    { emoji: "👏", label: "Аплодисменты", count: 1, mine: true },
    { emoji: "❤️", label: "Нравится", count: 0, mine: false },
  ];
  const view = render(
    <MessageReactions
      reactions={reactions}
      onToggle={(emoji) => {
        reactions = toggleReaction(reactions, emoji);
      }}
    />,
  );
  const applause = screen.getByRole("button", { name: "Аплодисменты, 1" });
  applause.focus();
  fireEvent.click(applause);
  view.rerender(
    <MessageReactions
      reactions={reactions}
      onToggle={(emoji) => {
        reactions = toggleReaction(reactions, emoji);
      }}
    />,
  );
  expect(screen.queryByRole("button", { name: "Аплодисменты, 1" })).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Добавить реакцию" }),
  );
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
