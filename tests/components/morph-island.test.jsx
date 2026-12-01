import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { MorphIsland } from "../../components/motion/morph-island";

window.matchMedia = (query) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() {
    return false;
  },
});

afterEach(cleanup);

test("autoplay advances into the timer without using the call title", async () => {
  render(<MorphIsland title="Studio" />);
  expect(screen.getByRole("button", { name: "Покой" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
  });
  expect(screen.getByRole("button", { name: "Таймер" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  expect(screen.getByText("Фокус")).toBeTruthy();
  expect(screen.queryByText("Studio")).toBeNull();
  expect(screen.queryByText("Мира Ли")).toBeNull();
});

test("the call is labeled by title and does not fall through from another activity", () => {
  const onCall = mock();
  render(<MorphIsland title="Studio" onCall={onCall} />);
  fireEvent.click(screen.getByRole("button", { name: "Звонок" }));
  expect(screen.getByText("Studio")).toBeTruthy();
  expect(screen.getByText("S")).toBeTruthy();
  expect(screen.queryByText("Мира Ли")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Принять звонок" }));
  expect(onCall.mock.calls).toEqual([[true]]);
  expect(screen.getByRole("button", { name: "Покой" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  expect(screen.queryByRole("button", { name: "Принять звонок" })).toBeNull();
});

test("a controlled activity stays until the parent advances", () => {
  const changed = mock();
  const view = render(<MorphIsland index={0} onIndexChange={changed} />);
  fireEvent.click(screen.getByRole("button", { name: "Таймер" }));
  expect(changed.mock.calls).toEqual([[1]]);
  expect(screen.getByRole("button", { name: "Покой" }).getAttribute("aria-pressed")).toBe("true");
  view.rerender(<MorphIsland index={1} onIndexChange={changed} />);
  expect(screen.getByRole("button", { name: "Таймер" }).getAttribute("aria-pressed")).toBe("true");
});
