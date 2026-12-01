import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { MagneticButton } from "../../components/motion/magnetic-button";

afterEach(cleanup);

test("a click runs the action, touch does not drag, and leaving resets the offset", () => {
  const clicked = mock();
  render(<MagneticButton onClick={clicked}>Открыть</MagneticButton>);
  const button = screen.getByRole("button", { name: "Открыть" });
  const follower = button.parentElement;
  const stage = follower.parentElement;
  fireEvent.pointerMove(stage, {
    clientX: 80,
    clientY: 40,
    pointerType: "touch",
  });
  expect(follower.style.transform).toBe("");
  fireEvent.pointerMove(stage, {
    clientX: 80,
    clientY: 40,
    pointerType: "mouse",
  });
  expect(follower.style.transform).toContain("translate(");
  expect(follower.style.transform).not.toBe("translate(0px,0px)");
  expect(follower.className).toContain("motion-reduce:transform-none");
  fireEvent.pointerLeave(stage);
  expect(follower.style.transform).toBe("translate(0px,0px)");
  fireEvent.click(button);
  expect(clicked).toHaveBeenCalledTimes(1);
});

test("a disabled button keeps its visible name and ignores the pointer and the click", () => {
  const clicked = mock();
  render(
    <MagneticButton disabled onClick={clicked}>
      Открыть
    </MagneticButton>,
  );
  const button = screen.getByRole("button", { name: "Открыть" });
  expect(button.disabled).toBe(true);
  const follower = button.parentElement;
  fireEvent.pointerMove(follower.parentElement, {
    clientX: 80,
    clientY: 40,
    pointerType: "mouse",
  });
  expect(follower.style.transform).toBe("");
  fireEvent.click(button);
  expect(clicked).not.toHaveBeenCalled();
});
