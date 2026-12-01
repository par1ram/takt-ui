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
  expect(container.querySelector("a").getAttribute("href")).toBe("/docs");
});
