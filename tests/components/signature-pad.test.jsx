import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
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
