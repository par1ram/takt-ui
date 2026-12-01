"use client";
import { cn } from "@/lib/utils";

import { useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

function stableKeys(labels: readonly string[]) {
  const seen = new Map<string, number>();
  return labels.map((label) => {
    const count = seen.get(label) ?? 0;
    seen.set(label, count + 1);
    return count === 0 ? label : label + "\0" + count;
  });
}

export function SegmentedControl({
  className,
  options = ["День", "Неделя", "Месяц"],
  value,
  defaultValue,
  label = "Период",
  onChange,
}: {
  className?: string;
  options?: string[];
  value?: string;
  defaultValue?: string;
  label?: string;
  onChange?: (index: number) => void;
}) {
  const [requested, setRequested] = useState(defaultValue ?? options[0] ?? "");
  const selected = value ?? requested;
  const found = options.indexOf(selected);
  const index = found < 0 ? 0 : found;
  const id = useId();
  const reduced = useReducedMotion();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const keys = stableKeys(options);
  if (!options.length) return null;

  function choose(next: number, focus = false) {
    const option = options[next];
    if (option === undefined) return;
    if (value === undefined) setRequested(option);
    onChange?.(next);
    if (focus) buttons.current[next]?.focus();
  }

  return (
    <div className={cn("grid min-w-0 max-w-full gap-3", className)}>
      <motion.div
        layoutScroll
        role="group"
        aria-label={label}
        className="relative flex w-fit max-w-full items-center overflow-x-auto [scrollbar-width:none] rounded-2xl border border-foreground/10 bg-muted p-1"
      >
        {options.map((opt, i) => (
          <button
            key={keys[i]}
            ref={(node) => {
              buttons.current[i] = node;
            }}
            type="button"
            aria-pressed={i === index}
            tabIndex={i === index ? 0 : -1}
            onKeyDown={(event) => {
              const moves: Record<string, number> = {
                ArrowRight: (i + 1) % options.length,
                ArrowLeft: (i + options.length - 1) % options.length,
                Home: 0,
                End: options.length - 1,
              };
              const next = moves[event.key];
              if (next === undefined) return;
              event.preventDefault();
              choose(next, true);
            }}
            onClick={() => choose(i)}
            className="relative min-h-9 shrink-0 cursor-pointer rounded-xl px-4 text-xs font-medium whitespace-nowrap"
          >
            {i === index ? (
              <motion.span
                aria-hidden="true"
                layoutId={reduced ? undefined : id}
                initial={false}
                transition={{ type: "spring", stiffness: 480, damping: 36 }}
                className="pointer-events-none absolute inset-0 rounded-[inherit] border border-foreground/10 bg-card shadow-sm"
              />
            ) : null}
            <span
              className={
                i === index
                  ? "relative z-10 text-primary"
                  : "relative z-10 text-foreground/75"
              }
            >
              {opt}
            </span>
          </button>
        ))}
      </motion.div>
    </div>
  );
}
