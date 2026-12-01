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

test("a finished stroke is reported from the pointer gesture", () => {
  const changed = mock();
  render(<SignaturePad onStrokesChange={changed} />);
  const canvas = document.querySelector("canvas");
  fireEvent.pointerDown(canvas, {
    pointerId: 1,
    button: 0,
    isPrimary: true,
    clientX: 8,
    clientY: 8,
  });
  fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 24, clientY: 18 });
  fireEvent.pointerUp(canvas, { pointerId: 1, clientX: 24, clientY: 18 });
  const strokes = changed.mock.calls.at(-1)[0];
  expect(strokes.length).toBe(1);
  expect(strokes[0].length).toBeGreaterThan(1);
  fireEvent.click(screen.getByRole("button", { name: "Отменить последний штрих" }));
  expect(changed.mock.calls.at(-1)[0]).toEqual([]);
});

test("the canvas name matches its caption, strokes stay controlled, and success waits", async () => {
  const caption = screen;
  const { rerender } = render(<SignaturePad strokes={[]} />);
  const label = caption.getByText("Поле для рисунка подписи");
  const canvas = document.querySelector("canvas");
  expect(canvas.getAttribute("aria-label")).toBeNull();
  expect(canvas.getAttribute("aria-labelledby")).toBe(label.id);
  expect(screen.getByRole("button", { name: "Отменить последний штрих" }).disabled).toBe(true);
  const strokes = [[{ x: 4, y: 8, width: 3 }]];
  rerender(<SignaturePad strokes={strokes} />);
  expect(screen.getByRole("button", { name: "Отменить последний штрих" }).disabled).toBe(false);
  cleanup();
  let finish = () => {};
  const save = mock(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  render(<SignaturePad defaultValue="Анна" onSave={save} />);
  const saveButton = screen.getByRole("button", { name: "Сохранить" });
  await act(async () => {
    fireEvent.click(saveButton);
  });
  expect(screen.queryByRole("alert")).toBeNull();
  expect(saveButton.disabled).toBe(true);
  expect(screen.getByRole("textbox", { name: "Подпись текстом" }).value).toBe("Анна");
  await act(async () => {
    finish();
  });
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.getByRole("button", { name: "Сохранить" }).disabled).toBe(false);
});
