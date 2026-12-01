import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { JellySlider } from "../../components/motion/jelly-slider";

afterEach(cleanup);

test("defaultValue starts the slider and onValueChange reports the next value", () => {
  const changed = mock();
  render(<JellySlider defaultValue={45} onValueChange={changed} />);
  const slider = screen.getByRole("slider", { name: "Упругость" });
  expect(slider.value).toBe("45");
  const thumb = document.querySelector("span.rounded-full.bg-primary");
  expect(thumb?.style.left ?? "").toBe("");
  expect(thumb?.parentElement?.style.transform).toBe("translateX(45%)");
  expect(document.querySelector("output")?.textContent).toContain("45%");
  fireEvent.change(slider, { target: { value: "70" } });
  expect(changed.mock.calls).toEqual([[70]]);
  expect(slider.value).toBe("70");
});

test("a controlled value stays put until the host renders the next number", () => {
  const changed = mock();
  const legacy = mock();
  const view = render(
    <JellySlider value={10} onValueChange={changed} onChange={legacy} />,
  );
  const slider = screen.getByRole("slider");
  fireEvent.pointerDown(slider, {
    button: 0,
    isPrimary: true,
    clientX: 4,
    clientY: 4,
  });
  fireEvent.pointerMove(slider, { clientX: 28, clientY: 4 });
  fireEvent.change(slider, { target: { value: "30" } });
  fireEvent.pointerUp(slider);
  expect(changed.mock.calls).toEqual([[30]]);
  expect(legacy.mock.calls).toEqual([[30]]);
  expect(slider.value).toBe("10");
  view.rerender(
    <JellySlider value={30} onValueChange={changed} onChange={legacy} />,
  );
  expect(screen.getByRole("slider").value).toBe("30");
});
