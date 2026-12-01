import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { ScrambleText } from "../../components/motion/scramble-text";

afterEach(() => {
  cleanup();
  delete window.matchMedia;
});

function media(reduced) {
  window.matchMedia = (query) => ({
    matches: reduced && query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {
      return false;
    },
  });
}

test("opens scrambled, and reduced motion still reveals the final text", () => {
  media(true);
  render(<ScrambleText text="SIGNAL" />);
  const hidden = document.querySelector("[aria-hidden]");
  expect(hidden.textContent).not.toBe("SIGNAL");
  fireEvent.click(screen.getByRole("button", { name: "SIGNAL — расшифровать" }));
  expect(hidden.textContent).toBe("SIGNAL");
  fireEvent.click(screen.getByRole("button", { name: "SIGNAL — расшифровать" }));
  expect(hidden.textContent).toBe("SIGNAL");
});

test("motion reveals the text once and a second click does not scramble it again", async () => {
  media(false);
  render(<ScrambleText text="NO" />);
  const hidden = document.querySelector("[aria-hidden]");
  expect(hidden.textContent).not.toBe("NO");
  fireEvent.click(screen.getByRole("button"));
  for (let step = 0; step < 12; step += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40));
    });
  }
  expect(hidden.textContent).toBe("NO");
  fireEvent.click(screen.getByRole("button"));
  expect(hidden.textContent).toBe("NO");
});
