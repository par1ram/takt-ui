import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { SlideToConfirm } from "../../components/motion/slide-to-confirm";

afterEach(cleanup);

test("a disabled slider ignores the keyboard and an enabled reset reports itself", () => {
  const confirm = mock();
  const reset = mock();
  const blocked = render(
    <SlideToConfirm disabled label="Отправка" onConfirm={confirm} onReset={reset} />,
  );
  const slider = screen.getByRole("slider", { name: "Отправка" });
  expect(slider.disabled).toBe(true);
  fireEvent.change(slider, { target: { value: "100" } });
  expect(confirm).not.toHaveBeenCalled();
  blocked.unmount();
  render(<SlideToConfirm label="Отправка" onConfirm={confirm} onReset={reset} />);
  const enabled = screen.getByRole("slider", { name: "Отправка" });
  fireEvent.change(enabled, { target: { value: "100" } });
  expect(confirm).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Сбросить подтверждение" }));
  expect(reset).toHaveBeenCalledTimes(1);
  expect(enabled.value).toBe("0");
});
