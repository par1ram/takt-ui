import "@happy-dom/global-registrator/register";
import { afterEach, beforeEach, expect, test } from "bun:test";
const { cleanup, render, screen } = await import("@testing-library/react/pure");
import { hasReducedMotionListener, prefersReducedMotion } from "motion-dom";
import { ChatPostBody } from "../../components/motion/chat-post";

afterEach(cleanup);
beforeEach(() => preferReduced(false));

function preferReduced(reduced) {
  prefersReducedMotion.current = reduced;
  if (hasReducedMotionListener.current) return;
  window.matchMedia = () => ({
    matches: reduced,
    media: "(prefers-reduced-motion: reduce)",
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent() {
      return false;
    },
  });
}

const post = {
  id: "release",
  author: "Майя",
  initials: "М",
  time: "10:00",
  text: "Сборка готова",
  resource: {
    title: "Методичка",
    detail: "Урок 2",
    href: "/llms.txt",
  },
};

test("a post stays visible and a new tab is announced on the link", () => {
  render(<ChatPostBody post={post} />);
  const article = screen.getByRole("article");
  expect(article.style.opacity).not.toBe("0");
  const link = screen.getByRole("link", { name: /новой вкладке/ });
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toContain("noopener");
  expect(link.getAttribute("href")).toBe("/llms.txt");
  expect(screen.getByText("Сборка готова")).toBeTruthy();
  expect(link.textContent).toContain("Методичка");
  expect(link.textContent).toContain("Урок 2");
  expect(article.style.height).toBe("");
  expect(article.style.width).toBe("");
});

test("reduced motion keeps the article in place and an empty post stays focusable", () => {
  preferReduced(true);
  const { unmount } = render(<ChatPostBody post={post} />);
  const article = screen.getByRole("article");
  expect(article.style.transform ?? "").not.toMatch(/translateY\([^0]/);
  unmount();
  render(
    <ChatPostBody
      post={{ ...post, text: " ", resource: undefined, code: undefined }}
    />,
  );
  const empty = screen.getByRole("article");
  expect(empty.tabIndex).toBe(0);
  expect(screen.getByText("Майя")).toBeTruthy();
  empty.focus();
  expect(document.activeElement).toBe(empty);
});
