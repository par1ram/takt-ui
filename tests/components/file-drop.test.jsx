import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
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
  const input = screen.getByLabelText("Выбрать файлы");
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
