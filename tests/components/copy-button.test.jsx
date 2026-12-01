import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { CopyButton } from "../../components/motion/copy-button";

afterEach(() => {
  cleanup();
  delete navigator.clipboard;
});

test("labels come from props and a late clipboard result does not replace the newer status", async () => {
  let rejectFirst;
  const write = mock()
    .mockImplementationOnce(() => new Promise((_, reject) => {
      rejectFirst = reject;
    }))
    .mockResolvedValueOnce(undefined);
  const copied = mock();
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: write },
  });
  render(
    <CopyButton
      text="alpha"
      label="Copy"
      copiedLabel="Copied"
      errorLabel="Failed"
      onCopy={copied}
    />,
  );
  const button = screen.getByRole("button", { name: "Copy" });
  fireEvent.click(button);
  fireEvent.click(button);
  await act(async () => {});
  expect(copied.mock.calls).toEqual([["alpha"]]);
  expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
  await act(async () => {
    rejectFirst(new Error("late"));
  });
  expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Failed" })).toBeNull();
  expect(screen.queryByText("Скопировано")).toBeNull();
});
