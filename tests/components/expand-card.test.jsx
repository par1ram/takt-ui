import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const animate = Element.prototype.animate;
Element.prototype.animate = function settledAnimate(...args) {
  const animation = animate.apply(this, args);
  animation.finished?.catch(() => {});
  return animation;
};
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { ExpandCard } from "../../components/motion/expand-card";

afterEach(cleanup);

test("title, cover and body stay present beside items", () => {
  const cover = 'https://cdn.example/a"b.png';
  render(
    <ExpandCard
      items={[{ title: "Список", cover: "cover.png", body: "Текст списка" }]}
      title="Шапка"
      cover={cover}
      body="Текст шапки"
    />,
  );
  expect(screen.getByText("Шапка")).toBeTruthy();
  expect(screen.getByText("Список")).toBeTruthy();
  expect(screen.getByText("Текст шапки")).toBeTruthy();
  const root = screen.getByText("Шапка").closest(".relative");
  expect(root.style.height).toBe("123px");
  expect(root.innerHTML).not.toContain("grayscale");
  fireEvent.click(screen.getByRole("button", { name: "Шапка" }));
  const article = screen.getByText("Шапка").closest("article");
  expect(root.style.height).toBe("208px");
  expect(article.style.height).toBe("208px");
  const image = [...article.querySelectorAll("[aria-hidden]")].find((node) => node.style.backgroundImage);
  expect(image.style.height).toBe("100px");
  expect(image.style.backgroundImage).toBe("url(" + JSON.stringify(cover) + ")");
});

test("a controlled card stays closed until the parent opens it, and an empty list announces itself", () => {
  const changed = mock();
  const view = render(<ExpandCard open={null} onOpenChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: /^Коллекция Glass/ }));
  expect(changed.mock.calls).toEqual([[0]]);
  expect(screen.getByRole("button", { name: /^Коллекция Glass/ }).getAttribute("aria-expanded")).toBe("false");
  view.rerender(<ExpandCard open={0} onOpenChange={changed} />);
  expect(screen.getByRole("button", { name: /^Коллекция Glass/ }).getAttribute("aria-expanded")).toBe("true");
  view.rerender(<ExpandCard items={[]} />);
  expect(screen.getByRole("status").textContent).toBe("Карточек нет");
});

test("the default collection does not special-case one cover", () => {
  const view = render(<ExpandCard />);
  expect(view.container.innerHTML).not.toContain("grayscale");
});
