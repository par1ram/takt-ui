import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { LessonOutline } from "../../components/motion/lesson-outline";

afterEach(cleanup);

const items = [
  { id: "a", title: "Первый" },
  { id: "b", title: "Второй", complete: true, excerpt: "Уже пройден" },
  {
    id: "c",
    title: "Ссылка",
    href: "/lessons/link",
    excerpt: "Фрагмент по ссылке",
  },
];

test("currentId follows the prop and a finished lesson is named in text", () => {
  const view = render(<LessonOutline items={items} currentId="a" />);
  expect(screen.getByRole("button", { name: /Первый/ }).getAttribute("aria-current")).toBe(
    "step",
  );
  view.rerender(<LessonOutline items={items} currentId="b" />);
  const current = screen.getByRole("button", { name: /Второй/ });
  expect(current.getAttribute("aria-current")).toBe("step");
  expect(current.textContent).toContain("Завершено");
  fireEvent.click(screen.getByRole("button", { name: /Первый/ }));
  expect(current.getAttribute("aria-current")).toBe("step");
});

test("a linked lesson shows its excerpt and a plain lesson reveals it on open", () => {
  const resume = mock();
  const view = render(
    <LessonOutline items={items} currentId="c" onResume={resume} />,
  );
  expect(screen.getByRole("status").textContent).toContain("Фрагмент по ссылке");
  fireEvent.click(screen.getByRole("link", { name: "Открыть урок" }));
  expect(resume.mock.calls).toEqual([["c"]]);
  view.rerender(
    <LessonOutline
      items={[{ id: "plain", title: "Границы", excerpt: "Якоря строки" }]}
      onResume={resume}
    />,
  );
  expect(screen.queryByRole("status")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Открыть урок" }));
  expect(screen.getByRole("status").textContent).toContain("Якоря строки");
});
