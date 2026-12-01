import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { Typewriter } from "../../components/motion/typewriter";

afterEach(cleanup);

function motionPreference(initial) {
  let matches = initial;
  const listeners = new Set();
  const media = {
    get matches() {
      return matches;
    },
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener(type, listener) {
      if (type === "change") listeners.add(listener);
    },
    removeEventListener(type, listener) {
      listeners.delete(listener);
    },
    addListener(listener) {
      listeners.add(listener);
    },
    removeListener(listener) {
      listeners.delete(listener);
    },
    dispatchEvent() {
      return false;
    },
  };
  const previous = window.matchMedia.bind(window);
  window.matchMedia = (query) =>
    String(query).includes("prefers-reduced-motion") ? media : previous(query);
  return {
    set(next) {
      matches = next;
      for (const listener of listeners) listener({ matches: next });
    },
    restore() {
      window.matchMedia = previous;
    },
  };
}

test("changing text restarts from zero and onComplete fires once", async () => {
  const preference = motionPreference(false);
  try {
    const done = mock();
    const view = render(<Typewriter text="ab" interval={12} onComplete={done} />);
    expect(screen.getByRole("button").textContent).toContain("ab");
    expect(done).not.toHaveBeenCalled();
    view.rerender(<Typewriter text="cd" interval={12} onComplete={done} />);
    expect(screen.getByRole("button").textContent).not.toContain("cd");
    for (let step = 0; step < 4; step += 1) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      await act(async () => {});
    }
    expect(screen.getByRole("button").textContent).toContain("cd");
    expect(done.mock.calls).toEqual([["cd"]]);
  } finally {
    preference.restore();
  }
});

test("the name contains the visible text and an empty string stays focusable", () => {
  const preference = motionPreference(false);
  try {
    const view = render(<Typewriter text="ab" />);
    const button = screen.getByRole("button", { name: /Напечатать:/ });
    expect(button.getAttribute("aria-label")).toBeNull();
    expect(button.textContent).toContain("ab");
    view.rerender(<Typewriter text="" />);
    const empty = screen.getByRole("button", { name: "Напечатать:" });
    empty.focus();
    expect(document.activeElement).toBe(empty);
  } finally {
    preference.restore();
  }
});

test("reduced motion shows the next sentence on the first frame", () => {
  const preference = motionPreference(true);
  try {
    const view = render(<Typewriter text="ab" />);
    view.rerender(<Typewriter text="cd" />);
    expect(screen.getByRole("button").textContent).toContain("cd");
  } finally {
    preference.restore();
  }
});

test("reduced motion applies for the whole run, not only the click", () => {
  const preference = motionPreference(false);
  try {
    const done = mock();
    render(<Typewriter text="abcdef" interval={40} onComplete={done} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button").textContent).not.toContain("abcdef");
    act(() => preference.set(true));
    expect(screen.getByRole("button").textContent).toContain("abcdef");
    expect(done.mock.calls).toEqual([["abcdef"]]);
  } finally {
    preference.restore();
  }
});
