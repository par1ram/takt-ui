import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { Scrubber } from "../../components/motion/scrubber";

afterEach(cleanup);

test("starts at 0 and shows the same upper bound in the label and the max", () => {
  render(<Scrubber frames={24.8} />);
  const slider = screen.getByRole("slider");
  expect(slider.value).toBe("0");
  expect(slider.getAttribute("max")).toBe("24");
  expect(screen.getByRole("status").textContent).toContain("0 / 24");
  expect(screen.getByRole("status").textContent).not.toContain("24.8");
});

test("reports the clamped frame when frames is below the start and keeps a controlled value", () => {
  const change = mock();
  const view = render(<Scrubber defaultValue={12} frames={5} onChange={change} />);
  expect(screen.getByRole("slider").value).toBe("5");
  expect(screen.getByRole("status").textContent).toContain("5 / 5");
  expect(change).toHaveBeenCalledWith(5);
  const controlled = mock();
  view.rerender(<Scrubber value={0} frames={10} onChange={controlled} />);
  fireEvent.change(screen.getByRole("slider"), { target: { value: "4" } });
  expect(controlled).toHaveBeenCalledWith(4);
  expect(screen.getByRole("slider").value).toBe("0");
  view.rerender(<Scrubber value={4} frames={10} onChange={controlled} />);
  expect(screen.getByRole("slider").value).toBe("4");
});
