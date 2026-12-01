import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { CartButton } from "../../components/motion/cart-button";

afterEach(cleanup);

function coverOf(view) {
  return view.container.querySelector("[aria-hidden]");
}

test("currency and locale format the price without repeating the title on the cover", () => {
  const view = render(
    <CartButton title="Постер" price={1800} locale="en-US" currency="USD" />,
  );
  expect(screen.getAllByText("Постер")).toHaveLength(1);
  expect(coverOf(view).getAttribute("aria-label")).toBeNull();
  expect(coverOf(view).getAttribute("role")).toBeNull();
  expect(screen.getByText("$1,800")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "В корзину" }));
  expect(screen.getAllByText("$1,800").length).toBeGreaterThan(1);
});

test("the default cover stays a safe image and a hostile url is dropped", () => {
  const safe = render(<CartButton title="Постер Orbit" />);
  expect(coverOf(safe).style.backgroundImage).toContain("data:image/webp");
  safe.unmount();
  const hostile = render(
    <CartButton cover={'");}body{background:red}'} title="Постер Orbit" />,
  );
  expect(coverOf(hostile).style.backgroundImage).toBe("");
  hostile.unmount();
  const script = render(
    <CartButton cover="javascript:alert(1)" title="Постер Orbit" />,
  );
  expect(coverOf(script).style.backgroundImage).toBe("");
  script.unmount();
  const relative = render(
    <CartButton cover="/photos/orbit.jpg" title="Постер Orbit" />,
  );
  expect(coverOf(relative).style.backgroundImage).toContain("/photos/orbit.jpg");
});
