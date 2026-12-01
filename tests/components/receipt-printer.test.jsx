import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { ReceiptPrinter } from "../../components/motion/receipt-printer";

afterEach(cleanup);

const order = { description: "Print", amount: 5, currency: "EUR" };

test("an invalid currency does not crash the render", () => {
  render(<ReceiptPrinter order={{ description: "Print", amount: 5, currency: "нет" }} />);
  const button = screen.getByRole("button", { name: /Оплатить/ });
  expect(button.textContent).toContain("5");
  expect(button.textContent).toContain("нет");
});

test("a rejected payment is visible", async () => {
  render(<ReceiptPrinter order={order} onPay={async () => {
    throw new Error("no");
  }} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Оплатить/ }));
  });
  expect(screen.getByRole("alert").textContent).toContain("Оплата не подтверждена");
  expect(screen.getByRole("button", { name: "Повторить оплату" })).toBeTruthy();
});

test("locale formats the amount and the section uses the visible merchant", () => {
  const { container } = render(
    <ReceiptPrinter merchant="Studio" locale="en-US" order={order} />,
  );
  const button = screen.getByRole("button", { name: /Оплатить/ });
  expect(button.textContent).toContain("5.00");
  expect(button.textContent).not.toContain("5,00");
  const section = container.querySelector("section");
  expect(section.getAttribute("aria-label")).toBeNull();
  const title = document.getElementById(section.getAttribute("aria-labelledby"));
  expect(title.textContent).toContain("Studio");
});

test("the receipt is withheld until onPay resolves", async () => {
  const pending = Promise.withResolvers();
  render(<ReceiptPrinter order={order} onPay={() => pending.promise} />);
  fireEvent.click(screen.getByRole("button", { name: /Оплатить/ }));
  expect(screen.getByRole("status").textContent).toContain("Обрабатываем заказ");
  expect(screen.queryByText(/OK-1/)).toBeNull();
  await act(async () => {
    pending.resolve({ orderId: "OK-1" });
  });
  expect(screen.queryByText(/OK-1/)).toBeNull();
  expect(screen.getByRole("status").textContent).toContain("Обрабатываем заказ");
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 40));
  });
  expect(screen.getByText(/OK-1/)).toBeTruthy();
});

test("cancel aborts onPay and ignores a late receipt", async () => {
  const pending = Promise.withResolvers();
  let signal;
  const pay = mock((_order, next) => {
    signal = next;
    return pending.promise;
  });
  render(<ReceiptPrinter order={order} onPay={pay} />);
  fireEvent.click(screen.getByRole("button", { name: /Оплатить/ }));
  fireEvent.click(screen.getByRole("button", { name: "Отмена" }));
  expect(signal.aborted).toBe(true);
  await act(async () => pending.resolve({ orderId: "LATE" }));
  expect(screen.queryByText("LATE")).toBeNull();
  expect(screen.getByRole("alert").textContent).toContain("Отмена");
});
