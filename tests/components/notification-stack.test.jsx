import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");

window.matchMedia = () => ({
  matches: true,
  media: "",
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent() {
    return false;
  },
});

const { NotificationStack } = await import("../../components/motion/notification-stack");

afterEach(cleanup);

function stackCount() {
  return screen.getByText("Уведомления").parentElement?.textContent?.replace(/\D/g, "") ?? "";
}

test("dismiss reports the id and a returned notification is visible again", () => {
  const dismiss = mock();
  const notes = [
    { id: "a", title: "One" },
    { id: "b", title: "Two" },
  ];
  const view = render(<NotificationStack notifications={notes} onDismiss={dismiss} />);
  fireEvent.click(screen.getByRole("button", { name: "Скрыть One" }));
  expect(dismiss.mock.calls).toEqual([["a"]]);
  expect(stackCount()).toBe("2");
  expect(screen.getByText("One")).toBeTruthy();
  view.rerender(<NotificationStack notifications={[{ id: "b", title: "Two" }]} onDismiss={dismiss} />);
  expect(stackCount()).toBe("1");
  view.rerender(<NotificationStack notifications={notes} onDismiss={dismiss} />);
  expect(stackCount()).toBe("2");
  expect(screen.getByText("One")).toBeTruthy();
});

test("a local card stays until onDismiss resolves and a rejection stays visible", async () => {
  const gate = Promise.withResolvers();
  const dismiss = mock(() => gate.promise);
  const view = render(<NotificationStack messages={["One", "Two"]} onDismiss={dismiss} />);
  fireEvent.click(screen.getByRole("button", { name: "Скрыть One" }));
  expect(stackCount()).toBe("2");
  await act(async () => {
    gate.resolve();
  });
  expect(stackCount()).toBe("1");
  view.unmount();
  render(
    <NotificationStack
      messages={["One", "Two"]}
      onDismiss={() => Promise.reject(new Error("offline"))}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Скрыть One" }));
  await act(async () => {});
  expect(screen.getByRole("alert").textContent).toContain("Не удалось скрыть");
  expect(screen.getByText("One")).toBeTruthy();
});

test("a message that leaves the list and comes back is shown again", () => {
  const view = render(<NotificationStack messages={["One", "Two"]} />);
  fireEvent.click(screen.getByRole("button", { name: "Скрыть One" }));
  expect(stackCount()).toBe("1");
  view.rerender(<NotificationStack messages={["Two"]} />);
  view.rerender(<NotificationStack messages={["One"]} />);
  expect(screen.getByText("One")).toBeTruthy();
  expect(stackCount()).toBe("1");
});
