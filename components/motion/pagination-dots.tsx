"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { panel } from "@/lib/takt-surface";

export function PaginationDots({
  className,
  pages = 5,
  value,
  onChange,
}: {
  className?: string;
  pages?: number;
  value?: number;
  onChange?: (index: number) => void;
}) {
  const [selected, setSelected] = useState(0);
  const total = Number.isFinite(pages) ? Math.max(0, Math.floor(pages)) : 0;
  const requested = value ?? selected;
  const index = total
    ? Math.max(0, Math.min(total - 1, Number.isFinite(requested) ? requested : 0))
    : 0;
  const start = Math.max(0, Math.min(index - 2, total - 5));
  function select(next: number) {
    if (next < 0 || next >= total) return;
    if (value === undefined) setSelected(next);
    onChange?.(next);
  }
  return (
    <div className={cn(panel + " grid justify-items-center gap-2", className)}>
      <output className="font-mono text-lg tabular-nums">
        {total ? String(index + 1).padStart(2, "0") : "00"}{" "}
        <span className="text-xs text-muted-foreground">/ {total}</span>
      </output>
      <div
        className="flex items-center gap-1"
        onKeyDown={(event) => {
          const next = (
            {
              Home: 0,
              End: total - 1,
              ArrowRight: Math.min(index + 1, total - 1),
              ArrowLeft: Math.max(0, index - 1),
            } as Record<string, number>
          )[event.key];
          if (next !== undefined && total) {
            event.preventDefault();
            select(next);
            const node = event.currentTarget;
            requestAnimationFrame(() =>
              node
                .querySelector<HTMLButtonElement>('[aria-current="page"]')
                ?.focus(),
            );
          }
        }}
      >
        {Array.from({ length: Math.min(total, 5) }, (_, i) => i + start).map(
          (i) => (
            <button
              key={i}
              type="button"
              tabIndex={i === index ? 0 : -1}
              aria-label={"Страница " + (i + 1)}
              aria-current={i === index ? "page" : undefined}
              onClick={() => select(i)}
              className="grid h-9 min-w-5 place-items-center rounded-full px-1"
            >
              <i
                aria-hidden
                className={cn(
                  "h-2 w-6 origin-center rounded-full motion-safe:transition-transform motion-safe:duration-300 motion-reduce:transition-none",
                  i === index ? "bg-primary" : "bg-foreground",
                )}
                style={{ transform: i === index ? "scaleX(1)" : "scaleX(0.333)" }}
              />
            </button>
          ),
        )}
      </div>
    </div>
  );
}
