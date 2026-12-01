import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { hasReducedMotionListener, prefersReducedMotion } from "motion-dom";
import { LessonCitation } from "../../components/motion/lesson-citation";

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

afterEach(cleanup);

test("defaultOpen shows the excerpt and the link uses the provided label", () => {
  render(
    <LessonCitation defaultOpen href="/lesson" linkLabel="К источнику" />,
  );
  expect(screen.getByRole("blockquote")).toBeTruthy();
  expect(screen.getByRole("link", { name: "К источнику" }).getAttribute("href")).toBe(
    "/lesson",
  );
});

test("a controlled citation reports open changes and stays closed until the host agrees", () => {
  const changed = mock();
  const returned = mock();
  const view = render(
    <LessonCitation
      title="React"
      open={false}
      onOpenChange={changed}
      onReturn={returned}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /React/ }));
  expect(changed.mock.calls).toEqual([[true]]);
  expect(screen.queryByRole("blockquote")).toBeNull();
  view.rerender(
    <LessonCitation
      title="React"
      open
      onOpenChange={changed}
      onReturn={returned}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Вернуться" }));
  expect(changed.mock.calls[1]).toEqual([false]);
  expect(returned).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("blockquote")).toBeTruthy();
});

test("return restores focus on the title, and a blank excerpt stays focusable", () => {
  preferReduced(true);
  const view = render(<LessonCitation title="React" excerpt="Абзац" returnLabel="Повторить" />);
  const opener = screen.getByRole("button", { name: /React/ });
  fireEvent.click(opener);
  expect(screen.getByRole("blockquote").textContent).toContain("Абзац");
  expect(document.activeElement).toBe(screen.getByRole("blockquote"));
  fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
  expect(document.activeElement).toBe(opener);
  expect(screen.queryByRole("blockquote")).toBeNull();

  view.rerender(<LessonCitation title="React" excerpt="   " open />);
  const blank = screen.getByRole("status");
  expect(blank.textContent).toContain("Нет данных");
  expect(screen.queryByRole("blockquote")).toBeNull();

  view.rerender(<LessonCitation title="" locator="" excerpt="" />);
  const empty = screen.getByRole("status");
  expect(empty.textContent).toContain("Нет данных");
  expect(empty.tabIndex).toBe(0);
  preferReduced(false);
});
