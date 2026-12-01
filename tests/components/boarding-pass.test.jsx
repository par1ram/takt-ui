import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { BoardingPass } from "../../components/motion/boarding-pass";

afterEach(cleanup);

test("the accessible name includes the flight and the visible details", () => {
  render(
    <BoardingPass
      from="LIS"
      to="OSL"
      flight="TK 024"
      seat="12A"
      gate="B12"
      boarding="10:05"
    />,
  );
  const pass = screen.getByRole("button", { name: /Посадочный талон/ });
  expect(pass.getAttribute("aria-expanded")).toBe("false");
  expect(screen.getAllByRole("button")).toHaveLength(1);
  expect(pass).toBe(screen.getByRole("button", { name: /Выход/ }));
  expect(pass).toBe(screen.getByRole("button", { name: /Посадка/ }));
  expect(pass).toBe(screen.getByRole("button", { name: /Место/ }));
  expect(pass).toBe(screen.getByRole("button", { name: /Штрихкод/ }));
  expect(screen.getByText("Выход")).toBeTruthy();
  expect(screen.getByText("B12")).toBeTruthy();
  fireEvent.click(pass);
  expect(pass.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(pass);
  expect(pass.getAttribute("aria-expanded")).toBe("false");
});
