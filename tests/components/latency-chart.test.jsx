import "@happy-dom/global-registrator/register";
import { afterEach, beforeEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen, waitFor } = await import(
  "@testing-library/react/pure"
);
import { hasReducedMotionListener, prefersReducedMotion } from "motion-dom";
import { LatencyChart } from "../../components/motion/latency-chart";

function preferReduced(reduced) {
  prefersReducedMotion.current = reduced;
  if (hasReducedMotionListener.current) return;
  window.matchMedia = () => ({
    matches: reduced,
    media: "(prefers-reduced-motion: reduce)",
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent() {
      return false;
    },
  });
}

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

test("a fractional cursor reads the nearest actual observation", () => {
  const view = render(<LatencyChart samples={pair} index={0.45} />);
  expect(screen.getByText(/95-й перцентиль · 10:00/)).toBeTruthy();
  view.rerender(<LatencyChart samples={pair} index={0.55} />);
  expect(screen.getByText(/95-й перцентиль · 10:05/)).toBeTruthy();
  expect(screen.getByLabelText("Время ответа p95 4 мс")).toBeTruthy();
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

test("the series is controlled, a new sample list selects the latest point, and an error is its own string", () => {
  const seriesChanged = mock();
  const view = render(
    <LatencyChart samples={pair} series="p95" onSeriesChange={seriesChanged} />,
  );
  const output = () => document.querySelector("output");
  expect(output()?.getAttribute("aria-label")).toContain("Время ответа");
  expect(output()?.getAttribute("aria-label")).toContain("p95");
  expect(output()?.getAttribute("aria-label")).toContain("4");
  expect(output()?.textContent).toContain("4");
  fireEvent.click(screen.getByRole("button", { name: "p50" }));
  expect(seriesChanged.mock.calls).toEqual([["p50"]]);
  expect(output()?.textContent).toContain("4");
  view.rerender(
    <LatencyChart samples={pair} series="p50" onSeriesChange={seriesChanged} />,
  );
  expect(output()?.textContent).toContain("3");
  expect(output()?.getAttribute("aria-label")).toContain("p50");

  view.rerender(<LatencyChart samples={pair} />);
  fireEvent.click(screen.getByRole("button", { name: "Предыдущий замер" }));
  expect(output()?.textContent).toContain("2");
  view.rerender(
    <LatencyChart
      samples={[
        { label: "11:00", p50: 8, p95: 9 },
        { label: "11:05", p50: 6, p95: 7 },
      ]}
    />,
  );
  expect(output()?.textContent).toContain("7");

  view.rerender(<LatencyChart samples={pair} error="Сеть недоступна" />);
  const alert = screen.getByRole("alert");
  expect(alert.textContent).toContain("Сеть недоступна");
  expect(alert.tabIndex).toBe(0);
  expect(document.querySelector("output")).toBeNull();
  expect(screen.queryByText("Пока нет измерений")).toBeNull();
});

test("reduced motion still changes the selected sample from the buttons", () => {
  preferReduced(true);
  render(<LatencyChart samples={pair} />);
  fireEvent.click(screen.getByRole("button", { name: "Предыдущий замер" }));
  expect(document.querySelector("output")?.textContent).toContain("2");
  const group = screen.getByRole("group", { name: "Перцентиль" });
  const pill = group.querySelector("span[style*='translateX']");
  expect(pill?.getAttribute("style")).toContain("translateX");
  expect(pill?.getAttribute("style")).not.toContain("layout");
  preferReduced(false);
});

test("the area gradient id used in url(#) has no colons", async () => {
  const { container } = render(<LatencyChart samples={pair} />);
  await waitFor(() => expect(container.querySelector("linearGradient")).toBeTruthy());
  const gradient = container.querySelector("linearGradient");
  expect(gradient.id.includes(":")).toBe(false);
  const painted = container.querySelector('[fill^="url(#"]');
  expect(painted?.getAttribute("fill")).toBe("url(#" + gradient.id + ")");
});
