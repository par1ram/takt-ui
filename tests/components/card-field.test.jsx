import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { CardField } from "../../components/motion/card-field";

afterEach(cleanup);

function setSecure(secure) {
  window.happyDOM.setURL(
    secure ? "https://shop.example/pay" : "http://shop.example/pay",
  );
  Object.defineProperty(window, "isSecureContext", {
    configurable: true,
    get: () => secure,
  });
}

test("an http page explains https and does not mount the payment field", () => {
  setSecure(false);
  render(<CardField mode="payment" />);
  expect(screen.getByRole("status").textContent).toContain("HTTPS");
  expect(screen.queryByRole("alert")).toBeNull();
  expect(document.querySelector("iframe,input")).toBeNull();
});

test("a payment field without Elements reports the load error in the same alert", async () => {
  const complete = mock();
  setSecure(true);
  render(<CardField mode="payment" onCompleteChange={complete} />);
  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain("Не удалось загрузить платёжную форму.");
  expect(complete.mock.calls).toEqual([[false]]);
  fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Не удалось загрузить платёжную форму.",
  );
});
