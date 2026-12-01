import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { BoardingPass } from "../../components/motion/boarding-pass";

afterEach(cleanup);

test("the accessible name is the flight, not the small labels", () => {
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
  expect(screen.queryByRole("button", { name: /Выход/ })).toBeNull();
  expect(screen.queryByRole("button", { name: /Посадка/ })).toBeNull();
  expect(screen.queryByRole("button", { name: /Место/ })).toBeNull();
  expect(screen.queryByRole("button", { name: /Штрихкод/ })).toBeNull();
  expect(screen.getByText("Выход")).toBeTruthy();
  expect(screen.getByText("B12")).toBeTruthy();
  fireEvent.click(pass);
  expect(pass.getAttribute("aria-expanded")).toBe("true");
  fireEvent.click(pass);
  expect(pass.getAttribute("aria-expanded")).toBe("false");
});
