import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { AssistantOrb } from "../../components/motion/siri-orb";

afterEach(cleanup);

function reducedMotion() {
  window.matchMedia = (query) => ({
    matches: String(query).includes("prefers-reduced-motion"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    },
    onchange: null,
  });
  window.IntersectionObserver = class {
    constructor(callback) {
      this.callback = callback;
    }
    observe() {
      this.callback([{ isIntersecting: true }]);
    }
    disconnect() {}
  };
}

test("reduced motion paints the orb without requestAnimationFrame", () => {
  reducedMotion();
  let frames = 0;
  const original = window.requestAnimationFrame;
  window.requestAnimationFrame = () => {
    frames += 1;
    return 1;
  };
  try {
    render(<AssistantOrb state="listening" />);
    expect(screen.getByRole("status").textContent).toContain("Слушаю");
    expect(frames).toBe(0);
  } finally {
    window.requestAnimationFrame = original;
  }
});

test("a controlled orb keeps state until the owner updates it", () => {
  reducedMotion();
  const change = mock();
  const view = render(
    <AssistantOrb state="thinking" showControls onStateChange={change} />,
  );
  expect(screen.getByRole("status").textContent).toContain("Обдумываю");
  fireEvent.click(screen.getByRole("button", { name: "Слушаю" }));
  expect(change.mock.calls).toEqual([["listening"]]);
  expect(screen.getByRole("status").textContent).toContain("Обдумываю");
  view.rerender(
    <AssistantOrb state="listening" showControls onStateChange={change} />,
  );
  expect(screen.getByRole("status").textContent).toContain("Слушаю");
});
