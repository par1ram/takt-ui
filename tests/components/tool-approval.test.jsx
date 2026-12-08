import "@happy-dom/global-registrator/register";
import { useState } from "react";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { ToolApproval } from "../../components/motion/tool-approval";
import { useActionFocus } from "../../lib/takt-focus";

afterEach(cleanup);

function FocusHarness() {
  const { root, focusAfterRender } = useActionFocus();
  const [, setTick] = useState(0);
  return (
    <div ref={root}>
      <button
        type="button"
        onClick={() => {
          focusAfterRender("[data-missing]");
          setTick((current) => current + 1);
        }}
      >
        Потерять
      </button>
    </div>
  );
}

test("a missed focus target returns to the action root", () => {
  render(<FocusHarness />);
  const button = screen.getByRole("button", { name: "Потерять" });
  button.focus();
  fireEvent.click(button);
  expect(document.activeElement).toBe(button.parentElement);
  expect(document.activeElement).not.toBe(document.body);
});

test("a sync decision still resolves and keeps focus on the replacement", () => {
  render(<ToolApproval />);
  const allow = screen.getByRole("button", { name: "Разрешить" });
  allow.focus();
  fireEvent.click(allow);
  expect(screen.getByText("Разрешено")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Сброс" }));
});

test("a pending decision stays in progress until it resolves or fails", async () => {
  const pending = Promise.withResolvers();
  const view = render(<ToolApproval onDecision={() => pending.promise} />);
  fireEvent.click(screen.getByRole("button", { name: "Разрешить" }));
  expect(screen.getByRole("status").textContent).toContain("Проверяем действие");
  expect(screen.queryByText("Разрешено")).toBeNull();
  expect(document.activeElement).not.toBe(document.body);
  await act(async () => {
    pending.resolve();
  });
  expect(screen.getByText("Разрешено")).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Сброс" }));

  const failed = Promise.withResolvers();
  view.rerender(<ToolApproval onDecision={() => failed.promise} />);
  fireEvent.click(screen.getByRole("button", { name: "Сброс" }));
  fireEvent.click(screen.getByRole("button", { name: "Отклонить" }));
  await act(async () => {
    failed.reject(new Error("no"));
  });
  expect(screen.getByRole("status").textContent).toContain("Не удалось выполнить");
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Повторить" }),
  );
});

test("a controlled phase stays on the prompt until the parent moves it", () => {
  const changed = mock();
  const view = render(<ToolApproval phase={{ kind: "prompt" }} onPhaseChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Разрешить" }));
  expect(changed.mock.calls[0][0]).toEqual({ kind: "done", allowed: true });
  expect(screen.getByRole("button", { name: "Разрешить" })).toBeTruthy();
  view.rerender(<ToolApproval phase={{ kind: "done", allowed: true }} onPhaseChange={changed} />);
  expect(screen.getByText("Разрешено")).toBeTruthy();
});

test("the same mounted card ignores earlier decisions for a new request ID", async () => {
  const first = Promise.withResolvers();
  const second = Promise.withResolvers();
  const changed = mock();
  const view = render(<ToolApproval
    requestId="first"
    action="Первое действие"
    onDecision={() => first.promise}
    onPhaseChange={changed}
  />);
  const card = screen.getByText("Первое действие").closest("section");
  fireEvent.click(screen.getByRole("button", { name: "Разрешить" }));
  view.rerender(<ToolApproval
    requestId="second"
    action="Второе действие"
    onDecision={() => second.promise}
    onPhaseChange={changed}
  />);
  expect(screen.getByText("Второе действие").closest("section")).toBe(card);
  fireEvent.click(screen.getByRole("button", { name: "Отклонить" }));
  const waiting = screen.getByRole("status");
  expect(document.activeElement).toBe(waiting);
  await act(async () => { first.resolve(); });
  expect(changed.mock.calls.map(([phase]) => phase)).toEqual([
    { kind: "waiting", allowed: true },
    { kind: "waiting", allowed: false },
  ]);
  expect(document.activeElement).toBe(waiting);
  await act(async () => { second.resolve(); });
  expect(screen.getByText("Отклонено")).toBeTruthy();
});

test("a server-owned outcome offers no local reset and survives a late response", async () => {
  const first = Promise.withResolvers();
  const view = render(<ToolApproval
    requestId="first"
    phase={{ kind: "prompt" }}
    onDecision={() => first.promise}
  />);
  fireEvent.click(screen.getByRole("button", { name: "Разрешить" }));
  view.rerender(<ToolApproval requestId="second" phase={{ kind: "done", allowed: false }} />);
  const outside = document.createElement("button");
  document.body.append(outside);
  outside.focus();
  try {
    await act(async () => { first.reject(new Error("offline")); });
    expect(screen.getByRole("status").textContent).toContain("Отклонено");
    expect(screen.queryByRole("button", { name: "Сброс" })).toBeNull();
    expect(document.activeElement).toBe(outside);
  } finally {
    outside.remove();
  }
});
