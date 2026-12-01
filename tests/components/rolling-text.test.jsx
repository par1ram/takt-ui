import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { RollingText } from "../../components/motion/rolling-text";

afterEach(cleanup);

test("an uncontrolled list advances through the provided words", () => {
  render(<RollingText words={["Альфа", "Бета"]} />);
  const button = screen.getByRole("button");
  expect(button.getAttribute("aria-label")).toContain("Альфа");
  fireEvent.click(button);
  expect(button.getAttribute("aria-label")).toContain("Бета");
});

test("a controlled index stays with the parent", () => {
  const change = mock();
  const view = render(<RollingText words={["Альфа", "Бета"]} index={0} onIndexChange={change} />);
  fireEvent.click(screen.getByRole("button"));
  expect(change).toHaveBeenCalledWith(1);
  expect(screen.getByRole("button").getAttribute("aria-label")).toContain("Альфа");
  view.rerender(<RollingText words={["Альфа", "Бета"]} index={1} onIndexChange={change} />);
  expect(screen.getByRole("button").getAttribute("aria-label")).toContain("Бета");
  fireEvent.keyDown(screen.getByRole("button"), { key: "ArrowLeft" });
  expect(change).toHaveBeenLastCalledWith(0);
});

test("an empty list renders nothing", () => {
  const { container } = render(<RollingText words={[]} />);
  expect(container.firstChild).toBeNull();
});
