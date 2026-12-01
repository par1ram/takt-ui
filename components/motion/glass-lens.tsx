"use client";
import { cn } from "@/lib/utils";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { ScanSearch } from "lucide-react";
import { glassCover } from "@/lib/takt-art-glass";

const lensSpot = { x: 0.58, y: 0.52 };
const lensFrame = 180;
const lensRadius = 32;

function coverImage(src: string) {
  return "url(" + JSON.stringify(src) + ")";
}

function lensPaint(
  x: number,
  y: number,
  width: number,
  height: number,
  zoom: number,
  radius: number,
) {
  const px = Math.max(0, Math.min(width, x));
  const py = Math.max(0, Math.min(height, y));
  return {
    backgroundSize: width * zoom + "px " + height * zoom + "px",
    backgroundPosition:
      radius - zoom * px + "px " + (radius - zoom * py) + "px",
    transform:
      "translate(" + (px - radius) + "px, " + (py - radius) + "px)",
    x: width > 0 ? px / width : 0,
    y: height > 0 ? py / height : 0,
  };
}

export function GlassLens({
  className,
  label = "Линза ×2",
  image = glassCover,
  zoomed: zoomedProp,
  defaultZoomed = false,
  onZoomedChange,
}: {
  className?: string;
  label?: string;
  image?: string;
  zoomed?: boolean;
  defaultZoomed?: boolean;
  onZoomedChange?: (zoomed: boolean) => void;
}) {
  const labelId = useId();
  const instructionsId = useId();
  const lens = useRef<HTMLSpanElement>(null);
  const spot = useRef(lensSpot);
  const frame = useRef({
    width: lensFrame,
    height: lensFrame,
    radius: lensRadius,
  });
  const [internalZoomed, setInternalZoomed] = useState(defaultZoomed);
  const zoomed = zoomedProp ?? internalZoomed;
  const zoom = zoomed ? 3 : 2;
  function setZoomed(next: boolean) {
    if (zoomedProp === undefined) setInternalZoomed(next);
    onZoomedChange?.(next);
  }
  function paint(
    x: number,
    y: number,
    width: number,
    height: number,
    nextZoom = zoom,
  ) {
    const node = lens.current;
    if (!node || width <= 0 || height <= 0) return;
    const radius = node.offsetWidth / 2 || frame.current.radius;
    const next = lensPaint(x, y, width, height, nextZoom, radius);
    spot.current = { x: next.x, y: next.y };
    frame.current = { width, height, radius };
    node.style.transform = next.transform;
    node.style.backgroundSize = next.backgroundSize;
    node.style.backgroundPosition = next.backgroundPosition;
  }
  useLayoutEffect(() => {
    const node = lens.current;
    const root = node?.parentElement;
    if (!node || !root) return;
    const width = root.clientWidth || lensFrame;
    const height = root.clientHeight || lensFrame;
    const radius = node.offsetWidth / 2 || lensRadius;
    const next = lensPaint(
      spot.current.x * width,
      spot.current.y * height,
      width,
      height,
      zoom,
      radius,
    );
    spot.current = { x: next.x, y: next.y };
    frame.current = { width, height, radius };
    node.style.transform = next.transform;
    node.style.backgroundSize = next.backgroundSize;
    node.style.backgroundPosition = next.backgroundPosition;
  }, [zoom]);
  return (
    <div
      role="button"
      aria-pressed={zoomed}
      aria-labelledby={labelId}
      onClick={() => setZoomed(!zoomed)}
      tabIndex={0}
      aria-describedby={instructionsId}
      className={cn(
        "relative aspect-square w-[180px] touch-pan-y overflow-hidden rounded-2xl border border-white/20 bg-cover shadow-[0_12px_24px_-9px_#17372c80] outline-offset-4",
        className,
      )}
      style={{ backgroundImage: coverImage(image) }}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        paint(
          event.clientX - rect.left,
          event.clientY - rect.top,
          event.currentTarget.clientWidth,
          event.currentTarget.clientHeight,
        );
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.currentTarget.click();
          return;
        }
        const keys: Record<string, [number, number]> = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
        };
        const delta = keys[event.key];
        if (!delta) return;
        event.preventDefault();
        const { clientWidth: width, clientHeight: height } = event.currentTarget;
        paint(
          spot.current.x * width + delta[0] * 8,
          spot.current.y * height + delta[1] * 8,
          width,
          height,
        );
      }}
    >
      <span id={instructionsId} className="sr-only">
        Лупа: перемещайте указателем или стрелками. Нажмите для смены увеличения
      </span>
      <span
        id={labelId}
        className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[9px] font-medium text-white"
      >
        <ScanSearch aria-hidden size={11} />
        {label}
      </span>
      <span
        ref={lens}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 size-16 rounded-full border border-white/75 shadow-[inset_2px_3px_5px_#ffffff77,inset_-2px_-3px_5px_#0004,0_4px_10px_#0005]"
        style={{ backgroundImage: coverImage(image) }}
      />
    </div>
  );
}
