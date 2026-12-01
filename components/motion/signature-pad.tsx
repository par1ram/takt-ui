// Ported from Kokonut UI (https://kokonutui.com/docs/inputs/signature-pad).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { cn } from "@/lib/utils";
import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { Undo2 } from "lucide-react";
import { panel, secondary } from "@/lib/takt-surface";

type StrokePoint = { x: number; y: number; width: number };
type Stroke = StrokePoint[];
type StrokeSource = readonly (readonly StrokePoint[])[];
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

function cloneStrokes(source: StrokeSource): Stroke[] {
  return source.map((stroke) => stroke.map((point) => ({ ...point })));
}

function paintCanvas(
  node: HTMLCanvasElement | null,
  scene: Stroke[],
  text: string,
) {
  if (!node) return;
  const ctx = prepare(node);
  if (!ctx) return;
  drawScene(ctx, scene, text);
}

export function SignaturePad({
  className,
  onSave,
  disabled = false,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  strokes,
  onStrokesChange,
}: {
  className?: string;
  onSave?: (png: string) => void | Promise<void>;
  disabled?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (text: string) => void;
  strokes?: StrokeSource;
  onStrokesChange?: (strokes: StrokePoint[][]) => void;
}) {
  const canvasLabel = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const owned = useRef<Stroke[]>([]);
  const drawingStrokes = useRef<Stroke[]>([]);
  const caption = useRef("");
  const drawing = useRef<number | null>(null);
  const [count, setCount] = useState(0);
  const [internal, setInternal] = useState(defaultValue);
  const [saveError, setSaveError] = useState(false);
  const [pending, setPending] = useState(false);
  const value = valueProp ?? internal;
  const busy = disabled || pending;
  const committedCount = strokes ? strokes.length : count;
  const ink = committedCount > 0 || value.trim().length > 0;
  function setTyped(next: string) {
    if (valueProp === undefined) setInternal(next);
    onValueChange?.(next);
  }
  function committed() {
    return strokes ? cloneStrokes(strokes) : owned.current;
  }
  function publish(next: Stroke[]) {
    drawing.current = null;
    drawingStrokes.current = next;
    if (strokes === undefined) owned.current = next;
    onStrokesChange?.(cloneStrokes(next));
    setCount(next.length);
  }
  function finishStroke() {
    if (drawing.current === null) return;
    publish(drawingStrokes.current);
  }
  async function save() {
    if (busy) return;
    const png = canvas.current?.toDataURL("image/png");
    if (!png || !onSave) return;
    setSaveError(false);
    setPending(true);
    try {
      await onSave(png);
    } catch {
      setSaveError(true);
    } finally {
      setPending(false);
    }
  }

  useEffect(() => {
    caption.current = value;
    const node = canvas.current;
    paintCanvas(
      node,
      drawing.current !== null
        ? drawingStrokes.current
        : strokes
          ? cloneStrokes(strokes)
          : owned.current,
      value,
    );
    const media = window.matchMedia("(resolution: " + pixelRatio() + "dppx)");
    const redraw = () => {
      paintCanvas(
        canvas.current,
        drawing.current !== null
          ? drawingStrokes.current
          : strokes
            ? cloneStrokes(strokes)
            : owned.current,
        caption.current,
      );
    };
    media.addEventListener("change", redraw);
    return () => media.removeEventListener("change", redraw);
  }, [value, count, strokes]);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * width) / Math.max(rect.width, 1),
      y: ((event.clientY - rect.top) * height) / Math.max(rect.height, 1),
      width: event.pointerType === "pen" ? 2 + event.pressure * 7 : 4,
    };
  }

  return (
    <div
      aria-busy={pending || undefined}
      className={cn(panel + " grid w-72 max-w-full gap-3", className)}
    >
      <span id={canvasLabel} className="text-xs text-muted-foreground">
        Поле для рисунка подписи
      </span>
      <canvas
        ref={canvas}
        width={width}
        height={height}
        tabIndex={busy ? -1 : 0}
        aria-disabled={busy || undefined}
        aria-labelledby={canvasLabel}
        className="aspect-[480/192] w-full touch-none rounded-lg border border-foreground/15 bg-[#f5f4ef] bg-[linear-gradient(transparent_77%,#babbad_77.5%,transparent_78%)] outline-offset-4"
        onPointerDown={(event) => {
          if (busy || !event.isPrimary || event.button !== 0) return;
          const mark = point(event);
          const next = committed();
          next.push([mark]);
          drawing.current = event.pointerId;
          drawingStrokes.current = next;
          paintCanvas(event.currentTarget, next, caption.current);
          setCount(next.length);
          event.currentTarget.setPointerCapture?.(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (drawing.current !== event.pointerId) return;
          const stroke = drawingStrokes.current.at(-1);
          if (!stroke) return;
          stroke.push(point(event));
          paintCanvas(event.currentTarget, drawingStrokes.current, caption.current);
        }}
        onLostPointerCapture={() => {
          finishStroke();
        }}
        onPointerCancel={() => {
          finishStroke();
        }}
        onPointerUp={() => {
          finishStroke();
        }}
      />
      <label className="grid gap-1 text-xs text-muted-foreground">
        Подпись текстом
        <input
          value={value}
          disabled={busy}
          onChange={(event) => setTyped(event.target.value)}
          className="h-8 rounded-lg border border-foreground/15 bg-background px-2 text-sm text-foreground"
        />
      </label>
      <div className="flex gap-1">
        <button
          type="button"
          className={secondary}
          disabled={busy || committedCount === 0}
          onClick={() => {
            const source =
              drawing.current !== null ? drawingStrokes.current : committed();
            publish(source.slice(0, -1));
            setSaveError(false);
          }}
        >
          <Undo2 aria-hidden size={14} />
          <span className="sr-only">Отменить последний штрих</span>
        </button>
        <button
          type="button"
          className={secondary}
          disabled={busy || !ink}
          onClick={() => {
            publish([]);
            setTyped("");
            setSaveError(false);
          }}
        >
          Очистить
        </button>
        <button
          type="button"
          className={secondary}
          disabled={busy || !ink}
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
