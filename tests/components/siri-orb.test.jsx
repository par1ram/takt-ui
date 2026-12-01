import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { AssistantOrb } from "../../components/motion/siri-orb";

afterEach(cleanup);

function installSurface(reduced) {
  const previousMedia = window.matchMedia;
  const previousObserver = window.IntersectionObserver;
  const previousContext = HTMLCanvasElement.prototype.getContext;
  window.matchMedia = (query) => ({
    matches: reduced && String(query).includes("prefers-reduced-motion"),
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
  let contexts = 0;
  HTMLCanvasElement.prototype.getContext = function getContext() {
    contexts += 1;
    const gradient = { addColorStop() {} };
    return new Proxy(
      {
        setTransform() {},
        clearRect() {},
        beginPath() {},
        arc() {},
        fill() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        createRadialGradient() {
          return gradient;
        },
      },
      {
        get(target, key) {
          if (key in target) return target[key];
          return () => {};
        },
        set() {
          return true;
        },
      },
    );
  };
  return {
    contexts: () => contexts,
    restore() {
      window.matchMedia = previousMedia;
      window.IntersectionObserver = previousObserver;
      HTMLCanvasElement.prototype.getContext = previousContext;
    },
  };
}

test("reduced motion paints the orb without requestAnimationFrame", () => {
  const surface = installSurface(true);
  let frames = 0;
  const original = window.requestAnimationFrame;
  window.requestAnimationFrame = () => {
    frames += 1;
    return 1;
  };
  try {
    render(<AssistantOrb state="listening" />);
    expect(screen.getByRole("status").textContent).toContain("Слушаю");
    expect(surface.contexts()).toBeGreaterThan(0);
    expect(frames).toBe(0);
  } finally {
    window.requestAnimationFrame = original;
    surface.restore();
  }
});

test("motion requests a frame only when the canvas context exists and motion is allowed", () => {
  const surface = installSurface(false);
  let frames = 0;
  const original = window.requestAnimationFrame;
  window.requestAnimationFrame = () => {
    frames += 1;
    return 1;
  };
  try {
    render(<AssistantOrb state="listening" />);
    expect(surface.contexts()).toBeGreaterThan(0);
    expect(frames).toBeGreaterThan(0);
  } finally {
    window.requestAnimationFrame = original;
    surface.restore();
  }
});

test("a controlled orb keeps state until the owner updates it", () => {
  const surface = installSurface(true);
  try {
    const change = mock();
    const view = render(
      <AssistantOrb state="thinking" showControls onStateChange={change} />,
    );
    expect(screen.getByRole("button", { name: "Сфера ассистента" }).textContent).toContain(
      "Сфера ассистента",
    );
    expect(screen.getByRole("status").textContent).toContain("Обдумываю");
    fireEvent.click(screen.getByRole("button", { name: "Слушаю" }));
    expect(change.mock.calls).toEqual([["listening"]]);
    expect(screen.getByRole("status").textContent).toContain("Обдумываю");
    view.rerender(
      <AssistantOrb state="listening" showControls onStateChange={change} />,
    );
    expect(screen.getByRole("status").textContent).toContain("Слушаю");
  } finally {
    surface.restore();
  }
});
