import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { ParallaxTicket } from "../../components/motion/parallax-ticket";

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
});
