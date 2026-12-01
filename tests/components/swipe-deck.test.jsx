import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { SwipeDeck } from "../../components/motion/swipe-deck";

const originalAnimate = HTMLElement.prototype.animate;

afterEach(() => {
  HTMLElement.prototype.animate = originalAnimate;
  cleanup();
});

function settleAnimation() {
  HTMLElement.prototype.animate = () => ({ finished: Promise.resolve(), cancel() {} });
}

test("the accessible name includes the position and every card has an indicator", () => {
  const cards = Array.from({ length: 13 }, (_, index) => ({
    title: "Card " + index,
    color: "#ccc",
    ink: "#111",
  }));
  render(<SwipeDeck cards={cards} />);
  const label = screen.getByRole("button", { name: /Card 0/ }).getAttribute("aria-label");
  expect(label).toContain("1 из 13");
  expect(label).toContain("01");
  expect(document.querySelectorAll("i").length).toBe(13);
  const dot = document.querySelector("i");
  expect(dot.getAttribute("style")).toContain("scaleX");
  expect(dot.className).not.toContain("transition-[width]");
});

test("swipe right keeps the card, and back is a separate move", async () => {
  settleAnimation();
  const swiped = mock();
  render(<SwipeDeck onSwipe={swiped} />);
  const card = screen.getByRole("button", { name: /Orbit/ });
  await act(async () => {
    fireEvent.keyDown(card, { key: "ArrowRight" });
  });
  expect(swiped.mock.calls).toEqual([[expect.objectContaining({ title: "Orbit" }), "right"]]);
  expect(screen.getByRole("button", { name: /Fold/ })).toBeTruthy();
  swiped.mockClear();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Назад" }));
  });
  expect(swiped).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: /Orbit/ }).getAttribute("aria-label")).toContain("1 из 3");
});

test("arrow left skips the card the same way a swipe left does", async () => {
  settleAnimation();
  const swiped = mock();
  render(<SwipeDeck onSwipe={swiped} />);
  await act(async () => {
    fireEvent.keyDown(screen.getByRole("button", { name: /Orbit/ }), { key: "ArrowLeft" });
  });
  expect(swiped.mock.calls).toEqual([[expect.objectContaining({ title: "Orbit" }), "left"]]);
  expect(screen.getByRole("button", { name: /Fold/ })).toBeTruthy();
});

test("an empty deck stays focusable, and a new list resets an uncontrolled index", async () => {
  settleAnimation();
  const first = [
    { title: "Orbit", color: "#ccc", ink: "#111" },
    { title: "Fold", color: "#ddd", ink: "#111" },
  ];
  const view = render(<SwipeDeck cards={first} />);
  const opener = screen.getByRole("button", { name: /Orbit/ });
  opener.focus();
  await act(async () => {
    fireEvent.keyDown(opener, { key: "ArrowRight" });
  });
  expect(screen.getByRole("button", { name: /Fold/ })).toBeTruthy();
  view.rerender(<SwipeDeck cards={[]} />);
  const empty = screen.getByRole("status");
  expect(empty.textContent).toBe("Колода пуста");
  expect(empty.tabIndex).toBe(0);
  expect(document.activeElement).toBe(empty);
  view.rerender(
    <SwipeDeck
      cards={[
        { title: "North", color: "#eee", ink: "#111" },
        { title: "South", color: "#ddd", ink: "#111" },
      ]}
    />,
  );
  expect(screen.getByRole("button", { name: /North/ }).getAttribute("aria-label")).toContain("1 из 2");
});

test("an empty deck announces itself and a controlled index stays on the chosen card", async () => {
  settleAnimation();
  const { rerender } = render(<SwipeDeck cards={[]} />);
  expect(screen.getByRole("status").textContent).toBe("Колода пуста");
  const cards = [
    { title: "Orbit", color: "#ccc", ink: "#111" },
    { title: "Fold", color: "#ddd", ink: "#111" },
  ];
  const changed = mock();
  rerender(<SwipeDeck cards={cards} index={1} onIndexChange={changed} />);
  expect(screen.getByRole("button", { name: /Fold/ })).toBeTruthy();
  await act(async () => {
    fireEvent.keyDown(screen.getByRole("button", { name: /Fold/ }), { key: "ArrowRight" });
  });
  expect(changed).toHaveBeenCalledWith(0);
  expect(screen.getByRole("button", { name: /Fold/ })).toBeTruthy();
});

test("an exit animation can be cancelled before the card leaves", async () => {
  let rejectFinished = () => {};
  HTMLElement.prototype.animate = () => ({
    finished: new Promise((_, reject) => {
      rejectFinished = reject;
    }),
    cancel() {
      rejectFinished(new DOMException("canceled", "AbortError"));
    },
  });
  const swiped = mock();
  render(<SwipeDeck onSwipe={swiped} />);
  const card = screen.getByRole("button", { name: /Orbit/ });
  fireEvent.keyDown(card, { key: "ArrowRight" });
  expect(swiped).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Назад" }));
  });
  expect(swiped).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: /Glass/ }).getAttribute("aria-label")).toContain("3 из 3");
});
