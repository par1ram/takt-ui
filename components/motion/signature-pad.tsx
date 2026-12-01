// Ported from Kokonut UI (https://kokonutui.com/docs/inputs/signature-pad).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Undo2 } from "lucide-react";
import { panel, secondary } from "@/lib/takt-surface";

type StrokePoint = { x: number; y: number; width: number };
type Stroke = StrokePoint[];
const width = 480;
const height = 192;

function paint(ctx: CanvasRenderingContext2D, a: StrokePoint, b: StrokePoint) {
  ctx.strokeStyle = ctx.fillStyle = "#23272e";
  ctx.lineCap = "round";
  ctx.lineWidth = b.width;
  if (a.x === b.x && a.y === b.y) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.width / 2, 0, 2 * Math.PI);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function pixelRatio() {
  const ratio = window.devicePixelRatio;
  return Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
}

function prepare(node: HTMLCanvasElement) {
  const ratio = pixelRatio();
  const bufferWidth = Math.round(width * ratio);
  const bufferHeight = Math.round(height * ratio);
  if (node.width !== bufferWidth) node.width = bufferWidth;
  if (node.height !== bufferHeight) node.height = bufferHeight;
  const ctx = node.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  next: Stroke[],
  text: string,
) {
  ctx.clearRect(0, 0, width, height);
  for (const stroke of next)
    stroke.forEach((point, index) =>
      paint(ctx, stroke[Math.max(0, index - 1)], point),
    );
  const caption = text.trim();
  if (!caption) return;
  ctx.fillStyle = "#23272e";
  ctx.font = "32px sans-serif";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(caption, 24, 158);
}

export function SignaturePad({
  className,
  onSave,
  disabled = false,
  value,
  defaultValue = "",
  onValueChange,
}: {
  className?: string;
  onSave?: (png: string) => void | Promise<void>;
  disabled?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (text: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const caption = useRef("");
  const drawing = useRef<number | null>(null);
  const [count, setCount] = useState(0);
  const [internal, setInternal] = useState(defaultValue);
  const [saveError, setSaveError] = useState(false);
  const typed = value ?? internal;
  const ink = count > 0 || typed.trim().length > 0;
  function setTyped(next: string) {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  }
  async function save() {
    const png = canvas.current?.toDataURL("image/png");
    if (!png || disabled) return;
    setSaveError(false);
    try {
      await onSave?.(png);
    } catch {
      setSaveError(true);
    }
  }

  function render(text: string) {
    const node = canvas.current;
    if (!node) return;
    const ctx = prepare(node);
    if (!ctx) return;
    drawScene(ctx, strokes.current, text);
  }

  useEffect(() => {
    caption.current = typed;
    render(typed);
    const media = window.matchMedia(
      "(resolution: " + pixelRatio() + "dppx)",
    );
    const redraw = () => render(caption.current);
    media.addEventListener("change", redraw);
    return () => media.removeEventListener("change", redraw);
  }, [typed, count]);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * width) / Math.max(rect.width, 1),
      y: ((event.clientY - rect.top) * height) / Math.max(rect.height, 1),
      width: event.pointerType === "pen" ? 2 + event.pressure * 7 : 4,
    };
  }

  return (
    <div className={cn(panel + " grid w-72 max-w-full gap-3", className)}>
      <canvas
        ref={canvas}
        width={width}
        height={height}
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-label="Поле для рисунка подписи"
        className="aspect-[480/192] w-full touch-none rounded-lg border border-foreground/15 bg-[#f5f4ef] bg-[linear-gradient(transparent_77%,#babbad_77.5%,transparent_78%)] outline-offset-4"
        onPointerDown={(event) => {
          if (disabled || !event.isPrimary || event.button !== 0) return;
          const ctx = prepare(event.currentTarget);
          if (!ctx) return;
          drawing.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          const mark = point(event);
          strokes.current.push([mark]);
          drawScene(ctx, strokes.current, caption.current);
          setCount(strokes.current.length);
        }}
        onPointerMove={(event) => {
          if (drawing.current !== event.pointerId) return;
          const stroke = strokes.current.at(-1);
          if (!stroke) return;
          stroke.push(point(event));
          render(caption.current);
        }}
        onLostPointerCapture={() => {
          drawing.current = null;
        }}
        onPointerCancel={() => {
          drawing.current = null;
        }}
        onPointerUp={() => {
          drawing.current = null;
        }}
      />
      <label className="grid gap-1 text-xs text-muted-foreground">
        Подпись текстом
        <input
          value={typed}
          disabled={disabled}
          onChange={(event) => setTyped(event.target.value)}
          className="h-8 rounded-lg border border-foreground/15 bg-background px-2 text-sm text-foreground"
        />
      </label>
      <div className="flex gap-1">
        <button
          type="button"
          className={secondary}
          disabled={disabled || !count}
          aria-label="Отменить последний штрих"
          onClick={() => {
            strokes.current = strokes.current.slice(0, -1);
            setCount(strokes.current.length);
          }}
        >
          <Undo2 size={14} />
        </button>
        <button
          type="button"
          className={secondary}
          disabled={disabled || !ink}
          onClick={() => {
            strokes.current = [];
            setTyped("");
            setCount(0);
            setSaveError(false);
          }}
        >
          Очистить
        </button>
        <button
          type="button"
          className={secondary}
          disabled={disabled || !ink}
          onClick={() => void save()}
        >
          Сохранить
        </button>
      </div>
      {saveError ? (
        <p role="alert" className="text-xs text-destructive">
          Не удалось сохранить подпись
        </p>
      ) : null}
    </div>
  );
}
