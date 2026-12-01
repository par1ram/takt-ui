import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
import { MotionGlobalConfig } from "motion-utils";

MotionGlobalConfig.skipAnimations = true;
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { GooThinking } from "../../components/motion/goo-thinking";

afterEach(cleanup);

test("the demo stays in thinking until activated and does not claim an application answer", async () => {
  render(<GooThinking reply="Секретный ответ" />);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
  });
  expect(screen.queryByText("Секретный ответ")).toBeNull();
  expect(screen.queryByText("Ответ готов")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Обработка…" }));
  expect(screen.getByText("Демоответ")).toBeTruthy();
  expect(screen.getByText("Секретный ответ")).toBeTruthy();
  expect(screen.queryByText("Ответ готов")).toBeNull();
  const answer = screen.getByRole("button", { name: /Демоответ/ });
  expect(answer.getAttribute("aria-expanded")).toBe("true");
  expect(answer.getAttribute("aria-label")).toBeNull();
  expect(answer.textContent).toContain("Секретный ответ");
});

test("an application phase stays on thinking until the host supplies the reply", () => {
  const changed = mock();
  const view = render(
    <GooThinking phase="thinking" reply="Секретный ответ" onPhaseChange={changed} />,
  );
  expect(screen.queryByText("Секретный ответ")).toBeNull();
  fireEvent.click(screen.getByRole("button"));
  expect(changed.mock.calls).toEqual([["reply"]]);
  expect(screen.queryByText("Ответ готов")).toBeNull();
  view.rerender(
    <GooThinking phase="reply" reply="Секретный ответ" onPhaseChange={changed} />,
  );
  expect(screen.getByText("Ответ готов")).toBeTruthy();
  expect(screen.getByText("Секретный ответ")).toBeTruthy();
});

test("the goo filter id used in url(#) has no colons", () => {
  const { container } = render(<GooThinking />);
  const filter = container.querySelector("filter");
  const group = container.querySelector("g");
  expect(filter?.id.includes(":")).toBe(false);
  expect(group?.getAttribute("filter")).toBe("url(#" + filter?.id + ")");
});
