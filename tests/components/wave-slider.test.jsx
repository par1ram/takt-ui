import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { WaveSlider } from "../../components/motion/wave-slider";

afterEach(cleanup);

test("dragging to zero remembers the last positive level", () => {
  const changed = mock();
  render(<WaveSlider defaultValue={60} onValueChange={changed} />);
  const slider = screen.getByRole("slider", { name: "Громкость" });
  expect(slider.getAttribute("min")).toBe("0");
  expect(slider.getAttribute("max")).toBe("100");
  fireEvent.change(slider, { target: { value: "25" } });
  fireEvent.change(slider, { target: { value: "0" } });
  expect(slider.value).toBe("0");
  fireEvent.click(screen.getByRole("button", { name: "Включить звук" }));
  expect(changed.mock.calls).toEqual([[25], [0], [25]]);
});

test("a controlled slider reports the next level and keeps value", () => {
  const changed = mock();
  const view = render(<WaveSlider value={40} onValueChange={changed} />);
  const slider = screen.getByRole("slider", { name: "Громкость" });
  fireEvent.change(slider, { target: { value: "15" } });
  expect(changed.mock.calls).toEqual([[15]]);
  expect(slider.value).toBe("40");
  view.rerender(<WaveSlider value={15} onValueChange={changed} />);
  fireEvent.change(slider, { target: { value: "0" } });
  view.rerender(<WaveSlider value={0} onValueChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Включить звук" }));
  expect(changed.mock.calls.at(-1)).toEqual([15]);
});
