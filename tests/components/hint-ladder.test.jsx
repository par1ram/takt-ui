import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { HintLadder } from "../../components/motion/hint-ladder";

afterEach(cleanup);

test("an empty hint list is not a dead 0 / 0 counter", () => {
  render(<HintLadder items={[]} />);
  expect(screen.queryByText("0 / 0")).toBeNull();
  expect(screen.getByText("Нет подсказок")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

test("defaultCount reveals that many hints and hide reports the reset", () => {
  const revealed = mock();
  const hidden = mock();
  const changed = mock();
  render(
    <HintLadder
      items={["Первая", "Вторая"]}
      defaultCount={1}
      onReveal={revealed}
      onHide={hidden}
      onCountChange={changed}
    />,
  );
  expect(screen.getByRole("listitem").textContent).toContain("Первая");
  fireEvent.click(screen.getByRole("button", { name: "Ещё подсказка" }));
  expect(revealed.mock.calls).toEqual([[1]]);
  expect(changed.mock.calls).toEqual([[2]]);
  fireEvent.click(screen.getByRole("button", { name: "Скрыть подсказки" }));
  expect(hidden).toHaveBeenCalledTimes(1);
  expect(changed.mock.calls[1]).toEqual([0]);
  expect(screen.queryByRole("listitem")).toBeNull();
});

test("a controlled count waits for the host before revealing the next hint", () => {
  const changed = mock();
  const view = render(
    <HintLadder items={["Первая"]} count={0} onCountChange={changed} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Открыть подсказку" }));
  expect(changed.mock.calls).toEqual([[1]]);
  expect(screen.queryByRole("listitem")).toBeNull();
  view.rerender(
    <HintLadder items={["Первая"]} count={1} onCountChange={changed} />,
  );
  expect(screen.getByRole("listitem").textContent).toContain("Первая");
});
