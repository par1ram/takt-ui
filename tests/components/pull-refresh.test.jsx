import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
import { useState } from "react";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { PullRefresh } from "../../components/motion/pull-refresh";

afterEach(cleanup);

function pointer(node, id, clientY) {
  return { pointerId: id, button: 0, isPrimary: true, clientY };
}

function Host() {
  const [title, setTitle] = useState("Старый.fig");
  return (
    <PullRefresh onRefresh={() => setTitle("Свежий.fig")}>
      <b>{title}</b>
    </PullRefresh>
  );
}

test("the refresh button name is separate from the file title", () => {
  render(<PullRefresh />);
  const button = screen.getByRole("button", { name: "Обновить" });
  expect(button.textContent).not.toContain("Макет");
  expect(screen.getByText("Макет студии.fig")).toBeTruthy();
  expect(screen.getByText("Недавние файлы").closest("button")).toBeNull();
});

test("the pull follows the finger and refreshes only past the threshold", async () => {
  const { container } = render(<PullRefresh />);
  const root = container.firstElementChild;
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Обновить" }));
  });
  expect(screen.getByRole("status").textContent).toContain("Версия 2");
  fireEvent.pointerDown(root, pointer(root, 1, 100));
  fireEvent.pointerMove(root, pointer(root, 1, 124));
  expect(root.style.getPropertyValue("--pull")).toBe("24px");
  fireEvent.pointerUp(root, pointer(root, 1, 124));
  expect(screen.getByRole("status").textContent).toContain("Версия 2");
  fireEvent.pointerDown(root, pointer(root, 2, 100));
  fireEvent.pointerMove(root, pointer(root, 2, 188));
  expect(root.style.getPropertyValue("--pull")).toBe("88px");
  await act(async () => {
    fireEvent.pointerUp(root, pointer(root, 2, 188));
  });
  expect(screen.getByRole("status").textContent).toContain("Версия 3");
});

test("onRefresh can replace the list slot", async () => {
  render(<Host />);
  expect(screen.queryByText("Макет студии.fig")).toBeNull();
  expect(screen.getByText("Старый.fig")).toBeTruthy();
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Обновить" }));
  });
  expect(screen.getByText("Свежий.fig")).toBeTruthy();
  expect(screen.queryByText("Старый.fig")).toBeNull();
});

test("an empty item list does not fall back to the sample file", () => {
  render(<PullRefresh items={[]} />);
  expect(screen.queryByText("Макет студии.fig")).toBeNull();
});
