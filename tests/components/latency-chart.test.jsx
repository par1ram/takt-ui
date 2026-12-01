import "@happy-dom/global-registrator/register";
import { afterEach, beforeEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { LatencyChart } from "../../components/motion/latency-chart";

const originalRect = Element.prototype.getBoundingClientRect;
beforeEach(() => {
  Element.prototype.getBoundingClientRect = () => ({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: 320,
    bottom: 160,
    width: 320,
    height: 160,
    toJSON() {
      return {};
    },
  });
});
afterEach(() => {
  Element.prototype.getBoundingClientRect = originalRect;
  cleanup();
});

const pair = [
  { label: "10:00", p50: 1, p95: 2 },
  { label: "10:05", p50: 3, p95: 4 },
];

test("empty, loading and a null sample are different states", () => {
  const view = render(<LatencyChart samples={[]} />);
  expect(screen.getByText("Пока нет измерений")).toBeTruthy();
  expect(screen.queryByText("Загрузка измерений")).toBeNull();
  view.rerender(<LatencyChart loading samples={pair} />);
  expect(screen.getByText("Загрузка измерений")).toBeTruthy();
  expect(screen.queryByText("Пока нет измерений")).toBeNull();
  expect(document.querySelector("output")).toBeNull();
  view.rerender(
    <LatencyChart samples={[{ label: "10:00", p50: null, p95: null }]} />,
  );
  expect(screen.getByText(/Нет замера/)).toBeTruthy();
  expect(document.querySelector("output")?.textContent).toContain("—");
  expect(screen.queryByText("Пока нет измерений")).toBeNull();
});

test("negative and non-finite samples are not shown as a missing measurement", () => {
  const view = render(
    <LatencyChart samples={[{ label: "10:00", p50: -4, p95: -4 }]} />,
  );
  expect(document.querySelector("output")?.textContent).toContain("-4");
  expect(screen.queryByText(/Нет замера/)).toBeNull();
  view.rerender(
    <LatencyChart samples={[{ label: "10:00", p50: 0, p95: 0 }]} />,
  );
  expect(document.querySelector("output")?.textContent).toContain("0");
  expect(screen.queryByText(/Нет замера/)).toBeNull();
  view.rerender(
    <LatencyChart
      samples={[{ label: "10:00", p50: 1, p95: Number.POSITIVE_INFINITY }]}
    />,
  );
  expect(screen.getByText(/Некорректное значение/)).toBeTruthy();
  expect(document.querySelector("output")?.textContent).not.toContain("—");
  view.rerender(
    <LatencyChart samples={[{ label: "10:00", p50: 1, p95: Number.NaN }]} />,
  );
  expect(document.querySelector("output")?.textContent).toContain("не число");
  expect(screen.queryByText(/Нет замера/)).toBeNull();
});

test("the selected index is reported and a controlled index waits for the host", () => {
  const changed = mock();
  const view = render(
    <LatencyChart samples={pair} index={1} onIndexChange={changed} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Предыдущий замер" }));
  expect(changed.mock.calls).toEqual([[0]]);
  expect(document.querySelector("output")?.textContent).toContain("4");
  view.rerender(
    <LatencyChart samples={pair} index={0} onIndexChange={changed} />,
  );
  expect(document.querySelector("output")?.textContent).toContain("2");
});

test("the area gradient id used in url(#) has no colons", () => {
  const { container } = render(<LatencyChart samples={pair} />);
  const gradient = container.querySelector("linearGradient");
  expect(gradient).toBeTruthy();
  expect(gradient.id.includes(":")).toBe(false);
  const painted = container.querySelector('[fill^="url(#"]');
  expect(painted?.getAttribute("fill")).toBe("url(#" + gradient.id + ")");
});
