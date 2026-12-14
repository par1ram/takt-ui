import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { CommandButton } from "../../components/motion/command-button";

afterEach(cleanup);

test("a closed popover leaves the command enabled and a dialog blocks it", () => {
  const execute = mock();
  const view = render(
    <>
      <CommandButton onExecute={execute} />
      <div role="dialog" popover="auto" />
    </>,
  );
  fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });
  expect(execute).toHaveBeenCalledTimes(1);
  view.rerender(
    <>
      <CommandButton onExecute={execute} />
      <div role="dialog" />
    </>,
  );
  fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });
  expect(execute).toHaveBeenCalledTimes(1);
});

test("one page listener runs the first shortcut and leaves shortcut={false} to the click", () => {
  const first = mock();
  const second = mock();
  const quiet = mock();
  let keydowns = 0;
  const original = window.addEventListener.bind(window);
  window.addEventListener = (type, listener, options) => {
    if (type === "keydown") keydowns += 1;
    return original(type, listener, options);
  };
  try {
    render(
      <>
        <CommandButton label="Один" onExecute={first} />
        <CommandButton label="Два" onExecute={second} />
        <CommandButton label="Тихий" shortcut={false} onExecute={quiet} />
      </>,
    );
    expect(keydowns).toBe(1);
    fireEvent.keyDown(window, { key: "Enter", ctrlKey: true });
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    expect(quiet).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Тихий/ }));
    expect(quiet).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /Тихий/ }).querySelector("kbd")).toBeNull();
  } finally {
    window.addEventListener = original;
  }
});

test("the counter waits until the command succeeds", async () => {
  let finish = () => {};
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  render(<CommandButton onExecute={() => pending} />);
  const button = screen.getByRole("button", { name: /Запустить/ });
  fireEvent.click(button);
  expect(button.querySelector("output").textContent).toBe("0");
  await act(async () => {
    finish();
    await pending;
  });
  expect(button.querySelector("output").textContent).toBe("1");
});

test("a rejected command does not advance the counter", async () => {
  render(<CommandButton onExecute={() => Promise.reject(new Error("нет"))} />);
  const button = screen.getByRole("button", { name: /Запустить/ });
  fireEvent.click(button);
  await act(async () => {
    await Promise.resolve();
  });
  expect(button.querySelector("output").textContent).toBe("0");
});
