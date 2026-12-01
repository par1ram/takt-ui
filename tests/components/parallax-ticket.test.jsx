import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { ParallaxTicket } from "../../components/motion/parallax-ticket";
import { prefersReducedMotion } from "motion-dom";

afterEach(cleanup);

test("the cover is an image source and is not concatenated into a CSS url", () => {
  const cover = 'x");background:url(https://evil.test/a';
  const { container } = render(<ParallaxTicket title="Night" date="18 NOV" cover={cover} />);
  expect(container.querySelector("img")?.getAttribute("src")).toBe(cover);
  for (const node of container.querySelectorAll("[style]")) {
    expect(node.getAttribute("style") ?? "").not.toContain("url(");
  }
  expect(container.innerHTML).not.toContain('url("');
  const button = screen.getByRole("button");
  expect(button.getAttribute("aria-pressed")).toBe("false");
  fireEvent.click(button);
  expect(button.getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByText("ОБОРОТ")).toBeTruthy();
  expect(screen.getByText("Night")).toBeTruthy();
  expect(button.getAttribute("aria-description")).toBeNull();
  const image = container.querySelector("img");
  expect(image?.getAttribute("style") ?? "").toContain("translate");
  expect(image?.getAttribute("style") ?? "").not.toContain("object-position");
});

test("back waits for the owner and a new ticket opens on the front", () => {
  const change = mock();
  const view = render(
    <ParallaxTicket title="Night" date="18 NOV" back={false} onBackChange={change} />,
  );
  const button = screen.getByRole("button", { name: /ADMIT ONE/ });
  expect(button.textContent).toContain("Night");
  expect(button.textContent).toContain("18 NOV");
  fireEvent.click(button);
  expect(change.mock.calls).toEqual([[true]]);
  expect(button.getAttribute("aria-pressed")).toBe("false");
  view.rerender(
    <ParallaxTicket title="Night" date="18 NOV" back onBackChange={change} />,
  );
  expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("true");
  view.rerender(<ParallaxTicket title="Day" date="19 NOV" />);
  expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("false");
  expect(screen.getByText("ADMIT ONE")).toBeTruthy();
});

test("a click flips the ticket when motion is reduced and the tilt stays off", () => {
  const previousMedia = window.matchMedia;
  const previous = prefersReducedMotion.current;
  window.matchMedia = (query) => ({
    matches: String(query).includes("prefers-reduced-motion"),
    media: String(query),
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    },
  });
  prefersReducedMotion.current = true;
  try {
    render(<ParallaxTicket title="Night" date="18 NOV" />);
    const button = screen.getByRole("button", { name: /Night/ });
    expect(button.getAttribute("style") ?? "").not.toContain("rotate");
    button.focus();
    fireEvent.click(button);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("ОБОРОТ")).toBeTruthy();
    expect(button.getAttribute("style") ?? "").not.toContain("rotate");
  } finally {
    prefersReducedMotion.current = previous;
    window.matchMedia = previousMedia;
  }
});
