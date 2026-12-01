import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { CommandButton } from "../../components/motion/command-button";

afterEach(cleanup);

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
