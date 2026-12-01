import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { StatCard } from "../../components/motion/stat-card";

afterEach(cleanup);

test("the daily axis follows the series length and the gradient id has no colon", () => {
  render(<StatCard />);
  expect(screen.queryByText("24:00")).toBeNull();
  expect(screen.getByText("00:00")).toBeTruthy();
  expect(screen.getByText("06:00")).toBeTruthy();
  const gradient = document.querySelector("linearGradient");
  const filled = document.querySelector("path[fill^='url']");
  expect(gradient.id.includes(":")).toBe(false);
  expect(filled.getAttribute("fill").includes(":")).toBe(false);
  const point = screen.getByRole("button", { name: "Значение 1: 12" });
  expect(point.className.includes("outline-none")).toBe(false);
  expect(point.className.includes("focus-visible:outline-2")).toBe(true);
});

test("seven daily points stay Monday through Sunday", () => {
  render(<StatCard />);
  fireEvent.click(screen.getByRole("button", { name: "День ↔" }));
  expect(screen.getByText("ПН")).toBeTruthy();
  expect(screen.getByText("ВС")).toBeTruthy();
});

test("a short week is not labelled Monday to Sunday", () => {
  render(<StatCard weekly={[4, 8, 3]} />);
  fireEvent.click(screen.getByRole("button", { name: "День ↔" }));
  expect(screen.queryByText("ПН")).toBeNull();
  expect(screen.queryByText("ВС")).toBeNull();
  expect(screen.getByText("1")).toBeTruthy();
  expect(screen.getByText("3")).toBeTruthy();
});

test("pointer movement updates the reading for the column under the pointer", () => {
  render(<StatCard />);
  const plot = screen.getByRole("button", { name: "Значение 1: 12" }).parentElement;
  plot.getBoundingClientRect = () => ({
    x: 0, y: 0, left: 0, top: 0, right: 140, bottom: 44, width: 140, height: 44, toJSON() { return {}; },
  });
  fireEvent.pointerMove(plot, { clientX: 130, clientY: 10 });
  expect(screen.getByRole("status").textContent).toBe("21");
  fireEvent.focus(screen.getByRole("button", { name: "Значение 3: 9" }));
  expect(screen.getByRole("status").textContent).toBe("9");
});
