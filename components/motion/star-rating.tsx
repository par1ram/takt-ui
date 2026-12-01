"use client";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

import { useId, useState } from "react";
import { Star } from "lucide-react";

export function StarRating({
  className,
  defaultValue = 0,
  value: valueProp,
  onChange,
  disabled = false,
}: {
  className?: string;
  defaultValue?: number;
  value?: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const [hover, setHover] = useState(0);
  const value = valueProp ?? internal;
  const clamped = Math.min(5, Math.max(0, Number.isFinite(value) ? value : 0));
  const shown = Math.round(clamped);
  const base = useId().replace(/:/g, "");
  function commit(next: number) {
    if (disabled) return;
    const resolved = Math.max(0, Math.min(5, next));
    if (valueProp === undefined) setInternal(resolved);
    onChange?.(resolved);
  }
  function choose(next: number) {
    commit(shown === next ? 0 : next);
  }
  return (
    <div
      className={cn(
        surfacePanel + " flex flex-wrap items-center justify-center gap-1",
        className,
      )}
      role="group"
      aria-labelledby={base + "-value"}
      onPointerLeave={() => setHover(0)}
      onKeyDown={(event) => {
        if (disabled) return;
        const next = (
          {
            ArrowRight: Math.min(5, shown + 1),
            ArrowUp: Math.min(5, shown + 1),
            ArrowLeft: Math.max(0, shown - 1),
            ArrowDown: Math.max(0, shown - 1),
            Home: 0,
            End: 5,
          } as Record<string, number>
        )[event.key];
        if (next === undefined) return;
        event.preventDefault();
        if (next !== shown) commit(next);
        document.getElementById(base + "-" + (next === 0 ? 1 : next))?.focus();
      }}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          type="button"
          key={i}
          id={base + "-" + i}
          disabled={disabled}
          tabIndex={shown === i || (shown === 0 && i === 1) ? 0 : -1}
          aria-label={i + " из 5"}
          aria-pressed={shown === i}
          onPointerEnter={() => {
            if (!disabled) setHover(i);
          }}
          onClick={() => choose(i)}
          className="grid size-8 place-items-center rounded-lg hover:bg-muted motion-safe:transition-colors"
        >
          <span
            key={shown === i ? "rated" : "idle"}
            className={
              shown === i
                ? "grid motion-safe:animate-in motion-safe:zoom-in-50"
                : "grid"
            }
          >
            <Star
              size={21}
              fill={i <= (hover || shown) ? "currentColor" : "none"}
            />
          </span>
        </button>
      ))}
      <output
        id={base + "-value"}
        className="ml-1 min-w-8 pl-1 font-mono text-xs tabular-nums"
      >
        {shown}/5
      </output>
    </div>
  );
}
