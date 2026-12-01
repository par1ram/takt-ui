import "@happy-dom/global-registrator/register";
import { Profiler } from "react";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { DetentDial } from "../../components/motion/detent-dial";

afterEach(cleanup);

function point(angle, radius = 40) {
  const rad = (angle * Math.PI) / 180;
  return {
    clientX: 58 + Math.sin(rad) * radius,
    clientY: 58 - Math.cos(rad) * radius,
    pointerId: 1,
    button: 0,
    isPrimary: true,
  };
}

function arm(input) {
  input.getBoundingClientRect = () => ({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 116,
    bottom: 116,
    width: 116,
    height: 116,
    toJSON() {},
  });
}

test("dial accepts value and defaultValue without adopting a drag the owner ignores", () => {
  const changed = mock();
  const view = render(<DetentDial label="Яркость" value={2} onChange={changed} />);
  const slider = screen.getByRole("slider", { name: /Яркость/ });
  fireEvent.change(slider, { target: { value: "7" } });
  expect(changed.mock.calls).toEqual([[7]]);
  expect(slider.value).toBe("2");
  view.rerender(<DetentDial label="Яркость" value={7} onChange={changed} />);
  expect(slider.value).toBe("7");
  cleanup();
  render(<DetentDial label="Яркость" defaultValue={1} />);
  const local = screen.getByRole("slider", { name: /Яркость/ });
  fireEvent.change(local, { target: { value: "3" } });
  expect(local.value).toBe("3");
});

test("passing through the center does not skip detents, and the drag angle stays off the render path", () => {
  let commits = 0;
  const changed = mock();
  const view = render(
    <Profiler id="dial" onRender={() => { commits += 1; }}>
      <DetentDial label="Уровень" onChange={changed} />
    </Profiler>,
  );
  const slider = screen.getByRole("slider", { name: /Уровень/ });
  arm(slider);
  const arrow = view.container.querySelector(".inset-1\\.5");
  const mounted = commits;
  const start = -135 + 4 * 27;
  fireEvent.pointerDown(slider, point(start));
  expect(arrow.style.transitionProperty).toBe("none");
  fireEvent.pointerMove(slider, point(start + 8));
  expect(commits).toBe(mounted);
  expect(arrow.style.transform).not.toBe("rotate(" + start + "deg)");
  fireEvent.pointerMove(slider, { ...point(0, 0), clientX: 58, clientY: 58 });
  fireEvent.pointerMove(slider, point(start + 60));
  expect(slider.value).toBe("4");
  expect(changed).not.toHaveBeenCalled();
  fireEvent.pointerUp(slider, point(start + 60));
  expect(arrow.style.transitionProperty).toBe("");
  expect(slider.value).toBe("4");
});

test("a non-finite value stays on the scale and a disabled dial ignores input", () => {
  const changed = mock();
  const view = render(<DetentDial label="Уровень" value={Number.NaN} onChange={changed} />);
  const slider = screen.getByRole("slider", { name: /Уровень/ });
  expect(slider.value).toBe("0");
  expect(slider.textContent ?? "").not.toContain("NaN");
  expect(screen.queryByText("NaN")).toBeNull();
  view.rerender(<DetentDial label="Уровень" value={3} disabled onChange={changed} />);
  const locked = screen.getByRole("slider", { name: /Уровень/ });
  fireEvent.change(locked, { target: { value: "8" } });
  expect(changed).not.toHaveBeenCalled();
  expect(locked.value).toBe("3");
});
