"use client";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

import { useState } from "react";
import { Star } from "lucide-react";

export function StarRating({
  className,
  defaultValue = 0,
  value,
  onChange,
}: {
  className?: string;
  defaultValue?: number;
  value?: number;
  onChange?: (value: number) => void;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const [hover, setHover] = useState(0);
  const rating = value ?? internal;
  const shown = Math.min(5, Math.max(0, Number.isFinite(rating) ? rating : 0));
  function choose(next: number) {
    const resolved = shown === next ? 0 : next;
    if (value === undefined) setInternal(resolved);
    onChange?.(resolved);
  }
  return (
    <div
      className={cn(
        surfacePanel + " flex flex-wrap items-center justify-center gap-1",
        className,
      )}
      role="group"
      aria-label="Оценка"
      onPointerLeave={() => setHover(0)}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          type="button"
          key={i}
          aria-label={i + " из 5"}
          aria-pressed={shown === i}
          onFocus={() => setHover(i)}
          onBlur={() => setHover(0)}
          onPointerEnter={() => setHover(i)}
          onClick={() => choose(i)}
          className="grid size-8 place-items-center rounded-lg hover:bg-muted motion-safe:transition-colors"
        >
          <Star
            key={shown === i ? "rated" : "idle"}
            className={
              shown === i
                ? "motion-safe:animate-in motion-safe:zoom-in-50 text-primary"
                : ""
            }
            size={21}
            fill={i <= (hover || shown) ? "currentColor" : "none"}
          />
        </button>
      ))}
      <output className="ml-1 min-w-8 pl-1 font-mono text-xs tabular-nums">
        {hover || shown}/5
      </output>
    </div>
  );
}
