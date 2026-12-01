import "@happy-dom/global-registrator/register";
import { afterEach, expect, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { InvitePeople } from "../../components/motion/invite-people";

afterEach(cleanup);

test("a team larger than the avatar row shows the remainder and can expand", () => {
  const members = Array.from({ length: 6 }, (_, index) => ({
    name: "N" + index,
    email: "n" + index + "@example.com",
  }));
  render(<InvitePeople members={members} />);
  expect(screen.getByText("6")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "N0" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Ещё 1/ }));
  expect(screen.getByRole("button", { name: "N0" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "N5" })).toBeTruthy();
});

test("a busy invite keeps a status message until the promise settles", async () => {
  let resolve = () => {};
  let reject = () => {};
  const onInvite = () =>
    new Promise((done, fail) => {
      resolve = done;
      reject = fail;
    });
  render(<InvitePeople members={[]} onInvite={onInvite} />);
  const input = screen.getByRole("textbox", { name: "Адрес коллеги" });
  fireEvent.change(input, { target: { value: "a@b.co" } });
  fireEvent.submit(input.form);
  expect(screen.getByRole("status").textContent).toContain("Приглашаем");
  expect(screen.getByRole("button", { name: "Приглашаем" })).toBeTruthy();
  await act(async () => reject(new Error("offline")));
  expect(screen.getByRole("status").textContent).toContain("Не удалось");
  expect(input.value).toBe("a@b.co");
  fireEvent.submit(input.form);
  expect(screen.getByRole("status").textContent).toContain("Приглашаем");
  await act(async () => resolve());
  expect(screen.getByRole("status").textContent).toContain("Добавлен a@b.co");
});

test("a replacement member list drops people added in the form", async () => {
  const view = render(
    <InvitePeople members={[{ name: "Мира", email: "mira@example.com" }]} />,
  );
  const input = screen.getByRole("textbox", { name: "Адрес коллеги" });
  fireEvent.change(input, { target: { value: "nova@example.com" } });
  await act(async () => {
    fireEvent.submit(input.form);
  });
  expect(screen.getByRole("button", { name: "nova" })).toBeTruthy();
  view.rerender(
    <InvitePeople members={[{ name: "Алекс", email: "alex@example.com" }]} />,
  );
  expect(screen.queryByRole("button", { name: "nova" })).toBeNull();
  expect(screen.getByRole("button", { name: "Алекс" })).toBeTruthy();
});
