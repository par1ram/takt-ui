import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { StreamingReply } from "../../components/motion/streaming-reply";

afterEach(cleanup);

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
