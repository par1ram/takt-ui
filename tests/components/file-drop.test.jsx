import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { FileDrop } from "../../components/motion/file-drop";

afterEach(cleanup);

function choose(input, files) {
  Object.defineProperty(input, "files", { configurable: true, value: files });
  fireEvent.change(input);
}

test("a passed list is shown and accept narrows the next selection", () => {
  const note = new File(["a"], "note.txt", { type: "text/plain" });
  const view = render(<FileDrop files={[note]} />);
  expect(screen.getByText("note.txt")).toBeTruthy();
  view.rerender(<FileDrop files={[]} />);
  expect(screen.queryByText("note.txt")).toBeNull();
  view.unmount();

  const chosen = mock();
  render(<FileDrop accept="image/png,.txt" onFiles={chosen} />);
  const input = screen.getByLabelText(/Прикрепить файлы/);
  expect(screen.getByText("Нет файлов")).toBeTruthy();
  expect(screen.queryByLabelText("Выбрать файлы")).toBeNull();
  expect(input.getAttribute("accept")).toBe("image/png,.txt");
  const png = new File(["a"], "a.png", { type: "image/png" });
  const pdf = new File(["b"], "b.pdf", { type: "application/pdf" });
  const txt = new File(["c"], "c.txt", { type: "text/plain" });
  choose(input, [png, pdf, txt]);
  expect(screen.getByText("a.png")).toBeTruthy();
  expect(screen.getByText("c.txt")).toBeTruthy();
  expect(screen.queryByText("b.pdf")).toBeNull();
  expect(chosen.mock.calls[0][0].map((file) => file.name)).toEqual(["a.png", "c.txt"]);
  fireEvent.drop(input.closest("label"), {
    dataTransfer: { files: [pdf], types: ["Files"] },
  });
  expect(screen.getByText("a.png")).toBeTruthy();
  expect(chosen).toHaveBeenCalledTimes(1);
});

test("the list appears only after a returned promise resolves", async () => {
  let resolve = () => {};
  const pending = new Promise((done) => {
    resolve = done;
  });
  const onFiles = mock(() => pending);
  const view = render(<FileDrop onFiles={onFiles} />);
  const input = screen.getByLabelText(/Прикрепить файлы/);
  const png = new File(["a"], "later.png", { type: "image/png" });
  choose(input, [png]);
  expect(screen.queryByText("later.png")).toBeNull();
  expect(input.disabled).toBe(true);
  await act(async () => {
    resolve();
    await pending;
  });
  expect(screen.getByText("later.png")).toBeTruthy();
  expect(screen.queryByText("Нет файлов")).toBeNull();

  const rejected = Promise.reject(new Error("offline"));
  view.rerender(<FileDrop onFiles={() => rejected} />);
  choose(screen.getByLabelText(/Заменить файлы/), [
    new File(["b"], "other.png", { type: "image/png" }),
  ]);
  await act(async () => {
    await rejected.catch(() => {});
  });
  expect(screen.getByText("later.png")).toBeTruthy();
  expect(screen.queryByText("other.png")).toBeNull();
});

test("disabled ignores a new selection and keeps the current list", () => {
  const chosen = mock();
  render(
    <FileDrop
      disabled
      files={[new File(["a"], "kept.txt", { type: "text/plain" })]}
      onFiles={chosen}
    />,
  );
  const input = screen.getByLabelText(/Заменить файлы/);
  expect(input.disabled).toBe(true);
  choose(input, [new File(["b"], "next.txt", { type: "text/plain" })]);
  expect(chosen).not.toHaveBeenCalled();
  expect(screen.getByText("kept.txt")).toBeTruthy();
  expect(screen.queryByText("next.txt")).toBeNull();
});
