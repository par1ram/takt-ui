import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { act, cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { SignaturePad } from "../../components/motion/signature-pad";

afterEach(cleanup);

test("a typed signature saves through onSave, scales the canvas and does not download", () => {
  const save = mock();
  const anchors = [];
  const original = document.createElement.bind(document);
  document.createElement = (tag, options) => {
    const node = original(tag, options);
    if (String(tag).toLowerCase() === "a") anchors.push(node);
    return node;
  };
  const previous = window.devicePixelRatio;
  Object.defineProperty(window, "devicePixelRatio", {
    configurable: true,
    value: 2,
  });
  try {
    render(<SignaturePad onSave={save} />);
    const canvas = document.querySelector("canvas");
    expect(canvas.width).toBe(960);
    expect(canvas.height).toBe(384);
    const saveButton = screen.getByRole("button", { name: "Сохранить" });
    expect(saveButton.disabled).toBe(true);
    fireEvent.change(screen.getByRole("textbox", { name: "Подпись текстом" }), {
      target: { value: "Анна" },
    });
    expect(saveButton.disabled).toBe(false);
    fireEvent.click(saveButton);
    expect(String(save.mock.calls[0][0]).startsWith("data:image/png")).toBe(true);
    expect(anchors.some((node) => node.download === "signature.png")).toBe(false);
  } finally {
    document.createElement = original;
    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      value: previous,
    });
  }
});

test("a controlled signature, a disabled pad, and a rejected save stay visible", async () => {
  const changed = mock();
  const { rerender } = render(
    <SignaturePad value="Анна" onValueChange={changed} />,
  );
  const canvas = document.querySelector("canvas");
  expect(canvas.tabIndex).toBe(0);
  expect(screen.getByRole("textbox", { name: "Подпись текстом" }).value).toBe("Анна");
  fireEvent.change(screen.getByRole("textbox", { name: "Подпись текстом" }), {
    target: { value: "Борис" },
  });
  expect(changed).toHaveBeenCalledWith("Борис");
  rerender(<SignaturePad value="Анна" disabled />);
  expect(canvas.tabIndex).toBe(-1);
  expect(screen.getByRole("button", { name: "Сохранить" }).disabled).toBe(true);
  cleanup();
  const save = mock(async () => {
    throw new Error("offline");
  });
  render(<SignaturePad defaultValue="Анна" onSave={save} />);
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Сохранить" }));
  });
  expect(screen.getByRole("alert").textContent).toBe("Не удалось сохранить подпись");
});

test("saving without onSave still does not download signature.png", () => {
  const anchors = [];
  const original = document.createElement.bind(document);
  document.createElement = (tag, options) => {
    const node = original(tag, options);
    if (String(tag).toLowerCase() === "a") anchors.push(node);
    return node;
  };
  try {
    render(<SignaturePad />);
    fireEvent.change(screen.getByRole("textbox", { name: "Подпись текстом" }), {
      target: { value: "Анна" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Сохранить" }));
    expect(anchors.some((node) => node.download === "signature.png")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Очистить" }));
    expect(screen.getByRole("button", { name: "Сохранить" }).disabled).toBe(true);
  } finally {
    document.createElement = original;
  }
});
