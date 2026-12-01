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

test("a new lesson list clears the local choice and an empty list stays focusable", () => {
  const changed = mock();
  const view = render(<LessonOutline items={items} title="Курс" onCurrentChange={changed} />);
  expect(screen.getByRole("navigation", { name: "Курс" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Второй/ }));
  expect(changed.mock.calls).toEqual([["b"]]);
  expect(screen.getByRole("button", { name: /Второй/ }).getAttribute("aria-current")).toBe(
    "step",
  );
  view.rerender(
    <LessonOutline
      title="Курс"
      onCurrentChange={changed}
      items={[
        { id: "z", title: "Новый" },
        { id: "b", title: "Второй", complete: true },
      ]}
    />,
  );
  expect(screen.getByRole("button", { name: /Новый/ }).getAttribute("aria-current")).toBe(
    "step",
  );
  view.rerender(
    <LessonOutline
      title="Курс"
      items={[
        { id: "a", title: "Первый" },
        { id: "a", title: "Копия" },
      ]}
    />,
  );
  expect(screen.getAllByRole("button", { name: /Первый/ }).length).toBe(1);
  expect(screen.queryByText("Копия")).toBeNull();
  view.rerender(<LessonOutline title="Курс" items={[]} />);
  const empty = screen.getByRole("status");
  expect(empty.textContent).toContain("Нет данных");
  expect(empty.tabIndex).toBe(0);
  expect(screen.queryByRole("button", { name: "Открыть урок" })).toBeNull();
  expect(screen.queryByRole("link", { name: "Открыть урок" })).toBeNull();
});
