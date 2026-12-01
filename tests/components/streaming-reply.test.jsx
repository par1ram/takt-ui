import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { StreamingReply } from "../../components/motion/streaming-reply";

afterEach(cleanup);

test("an empty reply stays on the preview and the button remains usable", () => {
  render(<StreamingReply text="   " />);
  const button = screen.getByRole("button", { name: "Показать ответ" });
  button.focus();
  fireEvent.click(button);
  expect(document.activeElement).toBe(button);
  expect(screen.getByText("Предпросмотр ответа")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Повторить" })).toBeNull();
});

test("pause holds the words that have already appeared", async () => {
  render(<StreamingReply text="Раз два три" />);
  fireEvent.click(screen.getByRole("button", { name: "Показать ответ" }));
  expect(screen.getByRole("button", { name: "Приостановить" })).toBeTruthy();
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 120));
  });
  fireEvent.click(screen.getByRole("button", { name: "Приостановить" }));
  const snapshot = document.querySelector("p").textContent;
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 200));
  });
  expect(document.querySelector("p").textContent).toBe(snapshot);
  expect(screen.getByRole("button", { name: "Продолжить" })).toBeTruthy();
});

test("reduced motion reveals the whole reply on the click", () => {
  const previous = window.matchMedia.bind(window);
  window.matchMedia = (query) => ({
    matches: String(query).includes("prefers-reduced-motion"),
    media: String(query),
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    },
  });
  try {
    render(<StreamingReply text="Раз два три" />);
    fireEvent.click(screen.getByRole("button", { name: "Показать ответ" }));
    expect(screen.getByRole("button", { name: "Повторить" })).toBeTruthy();
    expect(document.querySelector("p").textContent).toContain("Раз два три");
  } finally {
    window.matchMedia = previous;
  }
});

test("the reply is live, and a new text starts the preview over", async () => {
  const view = render(<StreamingReply text="Раз два три" />);
  const preview = screen.getByText("Предпросмотр ответа");
  expect(preview.getAttribute("aria-live")).toBe("polite");
  fireEvent.click(screen.getByRole("button", { name: "Показать ответ" }));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 120));
  });
  expect(screen.getByText(/Раз/)).toBeTruthy();
  view.rerender(<StreamingReply text="Новый ответ здесь" />);
  expect(screen.getByText("Предпросмотр ответа")).toBeTruthy();
  expect(screen.queryByText(/Раз/)).toBeNull();
});
