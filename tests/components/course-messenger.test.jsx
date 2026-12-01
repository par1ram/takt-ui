import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { CourseMessenger } from "../../components/motion/course-messenger";

afterEach(cleanup);

const channel = { id: "studio", name: "Studio", kind: "channel", topic: "Review" };
const first = { id: "a", author: "A", initials: "AA", time: "1", text: "Hello" };
const second = { id: "b", author: "A", initials: "AA", time: "2", text: "Later" };

function track(node) {
  let top = 0;
  Object.defineProperty(node, "scrollHeight", { configurable: true, get: () => 400 });
  Object.defineProperty(node, "clientHeight", { configurable: true, get: () => 100 });
  Object.defineProperty(node, "scrollTop", {
    configurable: true,
    get: () => top,
    set: (value) => {
      top = Number(value);
    },
  });
  return {
    get top() {
      return top;
    },
    set top(value) {
      top = value;
    },
  };
}

test("a new post does not pin the feed when the reader has moved up", () => {
  const added = [];
  const original = HTMLElement.prototype.addEventListener;
  HTMLElement.prototype.addEventListener = function listen(type, listener, options) {
    if (type === "scroll") added.push(options);
    return original.call(this, type, listener, options);
  };
  try {
    const view = render(
      <CourseMessenger channels={[channel]} messages={{ studio: [first] }} />,
    );
    const stream = screen.getByRole("article").parentElement;
    const scroll = track(stream);
    expect(added.some((options) => options && options.passive === true)).toBe(true);
    scroll.top = 0;
    fireEvent.scroll(stream);
    view.rerender(
      <CourseMessenger channels={[channel]} messages={{ studio: [first, second] }} />,
    );
    expect(scroll.top).toBe(0);
    expect(screen.getByText("Later")).toBeTruthy();
  } finally {
    HTMLElement.prototype.addEventListener = original;
  }
});

test("choosing a dialog focuses its composer and Enter posts the message", async () => {
  render(<CourseMessenger />);
  fireEvent.click(screen.getByRole("button", { name: "Выбрать диалог" }));
  fireEvent.click(screen.getByRole("button", { name: "Майя Ли" }));
  const box = screen.getByRole("textbox", { name: "Сообщение в Майя Ли" });
  expect(document.activeElement).toBe(box);
  fireEvent.change(box, { target: { value: "Личный вопрос" } });
  fireEvent.keyDown(box, {
    key: "Enter",
    code: "Enter",
    keyCode: 13,
    which: 13,
    isComposing: false,
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(box.value).toBe("");
  expect(screen.getByText("Личный вопрос").tagName).toBe("P");
});

test("a feed that is already at the end follows a new post", () => {
  const view = render(
    <CourseMessenger channels={[channel]} messages={{ studio: [first] }} />,
  );
  const stream = screen.getByRole("article").parentElement;
  const scroll = track(stream);
  scroll.top = 300;
  fireEvent.scroll(stream);
  view.rerender(
    <CourseMessenger channels={[channel]} messages={{ studio: [first, second] }} />,
  );
  expect(scroll.top).toBe(400);
});
