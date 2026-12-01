import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, render } = await import("@testing-library/react/pure");
import { RollLinks } from "../../components/motion/roll-links";

afterEach(cleanup);

test("the roll uses a 450ms duration instead of a missing duration-450 token", () => {
  const { container } = render(<RollLinks label="Документация" href="/docs" />);
  const marks = [...container.querySelectorAll("[class*='duration-']")];
  expect(marks.length).toBe(2);
  for (const node of marks) {
    expect(node.className).toContain("duration-[450ms]");
    expect(node.className).not.toContain("duration-450");
  }
  const link = container.querySelector("a");
  expect(link.getAttribute("href")).toBe("/docs");
  expect(link.getAttribute("aria-label")).toBeNull();
  expect(link.textContent).toContain("Документация");
  const copies = [...link.querySelectorAll("span")].filter((node) => node.textContent === "Документация");
  expect(copies).toHaveLength(2);
  expect(copies[0].getAttribute("aria-hidden")).toBeNull();
  expect(copies[1].getAttribute("aria-hidden")).toBe("true");
  expect(copies[0].className).toContain("motion-safe:transition-transform");
  expect(copies[0].className).toContain("group-hover:-translate-y-full");
  expect(copies[1].className).toContain("translate-y-full");
  expect(copies[1].className).toContain("group-hover:translate-y-0");
});
