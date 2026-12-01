import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { ExposureSlider } from "../../components/motion/exposure-slider";

afterEach(cleanup);

test("the value text matches the visible exposure and the cover is escaped", () => {
  const image = 'https://cdn.example/a"b.png';
  render(<ExposureSlider defaultValue={0.2} image={image} />);
  const slider = screen.getByRole("slider", { name: "Экспозиция" });
  const caption = screen.getByText("+0.2 EV");
  expect(slider.getAttribute("aria-valuetext")).toBe(caption.textContent);
  const preview = screen.getByRole("img", { name: "Предпросмотр экспозиции" });
  expect(preview.style.backgroundImage).toBe("url(" + JSON.stringify(image) + ")");
});

test("a controlled exposure waits for the owner and clamps to a tighter range", () => {
  const changed = mock();
  const view = render(<ExposureSlider value={0} onChange={changed} />);
  fireEvent.change(screen.getByRole("slider"), { target: { value: "0.4" } });
  expect(changed.mock.calls[0][0]).toBeCloseTo(0.4);
  expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("0.0 EV");
  view.rerender(<ExposureSlider value={1.2} max={0.4} onChange={changed} />);
  expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("+0.4 EV");
  expect(screen.getByText("+0.4 EV").textContent).toBe("+0.4 EV");
});

test("an uncontrolled exposure clamps when max shrinks", () => {
  const view = render(<ExposureSlider defaultValue={1.2} />);
  view.rerender(<ExposureSlider max={0.4} />);
  expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("+0.4 EV");
});

test("compare uses the visible label and the thumb moves by transform", () => {
  const changed = mock();
  const view = render(<ExposureSlider comparing={false} onCompareChange={changed} />);
  const compare = screen.getByRole("button", { name: "Сравнить с оригиналом" });
  expect(compare.textContent).toBe("Сравнить с оригиналом");
  fireEvent.click(compare);
  expect(changed.mock.calls).toEqual([[true]]);
  expect(compare.getAttribute("aria-pressed")).toBe("false");
  view.rerender(<ExposureSlider comparing onCompareChange={changed} />);
  const after = screen.getByRole("button", { name: "До / После" });
  expect(after.textContent).toBe("До / После");
  expect(after.getAttribute("aria-pressed")).toBe("true");
  const thumb = view.container.querySelector("i.w-1");
  expect(thumb.style.left).toBe("");
  expect(thumb.style.transform).toContain("translate3d");
});
