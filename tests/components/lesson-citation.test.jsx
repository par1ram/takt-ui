import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { LessonCitation } from "../../components/motion/lesson-citation";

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
