import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";

const nativeAnimate = Element.prototype.animate;
Element.prototype.animate = function animate(...args) {
  const animation = nativeAnimate.apply(this, args);
  void animation.finished?.catch(() => {});
  return animation;
};
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { VoiceInput } from "../../components/motion/voice-input";

afterEach(cleanup);

test("the page can show and clear a saved recording", () => {
  const saved = new Blob(["a"], { type: "audio/webm" });
  const view = render(<VoiceInput value={saved} />);
  expect(document.querySelector("audio")).toBeTruthy();
  view.rerender(<VoiceInput value={null} />);
  expect(document.querySelector("audio")).toBeNull();
});

test("the clock is text and a refused microphone calls onError", async () => {
  const error = new Error("denied");
  const onError = mock();
  const previous = navigator.mediaDevices;
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: () => Promise.reject(error) },
  });
  try {
    render(<VoiceInput onError={onError} />);
    const time = screen.getByText((_, element) => {
      return (
        element?.classList.contains("tabular-nums") === true &&
        element.textContent?.includes("0:00") === true &&
        element.textContent?.includes("Время записи") === true
      );
    });
    expect(time.getAttribute("aria-label")).toBeNull();
    expect(time.textContent).toContain("0:00");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Записать голос" }));
    });
    expect(onError.mock.calls).toEqual([[error]]);
    expect(screen.getByRole("status").textContent).toContain("Микрофон недоступен");
  } finally {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: previous,
    });
  }
});
