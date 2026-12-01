import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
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
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Повторить" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
  expect((await screen.findByRole("alert")).textContent).toContain(
    "Не удалось загрузить платёжную форму.",
  );
});

test("a controlled demo card waits for the owner and a rejection keeps the mask", async () => {
  const change = mock(() => Promise.reject(new Error("offline")));
  const view = render(<CardField value="" onChange={change} />);
  const button = screen.getByRole("button", { name: "Подставить тестовую карту" });
  await act(async () => {
    fireEvent.click(button);
  });
  expect(change.mock.calls).toEqual([["4242424242424242"]]);
  expect(screen.getByRole("button", { name: "Подставить тестовую карту" })).toBeTruthy();
  expect(screen.getByRole("status").textContent).toContain("••••");
  view.rerender(
    <CardField value="4242424242424242" onChange={change} />,
  );
  expect(screen.getByRole("status").textContent).toContain("4242");
  expect(screen.getByRole("button", { name: "Сбросить" })).toBeTruthy();
});
