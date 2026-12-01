// Ported from SmoothUI (https://smoothui.dev/docs/components/scrubber).
// Copyright (c) 2024 Eduardo Calvo. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

import { useEffect, useRef, useState } from "react";

function upperBound(frames: number) {
  return Math.max(0, Math.floor(Number.isFinite(frames) ? frames : 0));
}

function clampFrame(value: number, max: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, value));
}

export function Scrubber({
  className,
  frames = 60,
  defaultValue = 0,
  value,
  onChange,
}: {
  className?: string;
  frames?: number;
  defaultValue?: number;
  value?: number;
  onChange?: (frame: number) => void;
}) {
  const max = upperBound(frames);
  const [cap, setCap] = useState(max);
  const [internal, setInternal] = useState(defaultValue);
  if (cap !== max) {
    const nextCap = Math.min(cap, max);
    setCap(max);
    if (value === undefined) setInternal((current) => clampFrame(current, nextCap));
  }
  const requested = value ?? internal;
  const frame = clampFrame(requested, max);
  const notified = useRef<number | null>(null);
  useEffect(() => {
    if (requested === frame) {
      notified.current = null;
      return;
    }
    if (notified.current === frame) return;
    notified.current = frame;
    onChange?.(frame);
  }, [requested, frame, onChange]);
  function commit(next: number) {
    const clamped = clampFrame(next, max);
    if (value === undefined) setInternal(clamped);
    onChange?.(clamped);
  }
  return (
    <label className={cn(surfacePanel + " grid w-56 gap-2", className)}>
      <span className="flex justify-between text-xs">
        Кадр{" "}
        <output className="font-mono">
          {frame} / {max}
        </output>
      </span>
      <span
        className="relative has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 h-8 rounded-sm border-b border-foreground/25 bg-muted text-muted-foreground"
        style={{
          background:
            "repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px 8px)",
        }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-full"
          style={{
            transform:
              "translateX(" + (frame / Math.max(1, max)) * 100 + "%)",
          }}
        >
          <i className="absolute -top-1 left-0 h-9 w-[2px] -translate-x-1/2 rounded bg-primary before:absolute before:-left-1 before:h-2 before:w-2.5 before:rounded-sm before:bg-primary" />
        </span>
        <input
          className="absolute inset-0 w-full cursor-ew-resize opacity-0"
          aria-label={"Кадр " + frame + " / " + max}
          type="range"
          min={0}
          max={max}
          value={frame}
          onChange={(e) => commit(Number(e.target.value))}
        />
      </span>
    </label>
  );
}
