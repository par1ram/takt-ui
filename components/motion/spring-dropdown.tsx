"use client";

import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronDown } from "lucide-react";
import { panel } from "@/lib/takt-surface";
import { cn } from "@/lib/utils";

function stableKeys(labels: readonly string[]) {
  const seen = new Map<string, number>();
  return labels.map((label) => {
    const count = seen.get(label) ?? 0;
    seen.set(label, count + 1);
    return count === 0 ? label : label + "\0" + count;
  });
}

export function SpringDropdown({
  className,
  options = ["В работе", "На проверке", "Готово"],
  value,
  defaultValue,
  label = "Статус",
  onSelect,
}: {
  className?: string;
  options?: string[];
  value?: string;
  defaultValue?: string;
  label?: string;
  onSelect?: (value: string) => void;
}) {
  const [requested, setRequested] = useState(defaultValue ?? options[0] ?? "");
  const [open, setOpen] = useState(false);
  const selected = value ?? requested;
  const shown = options.includes(selected) ? selected : options[0];
  const trigger = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const labelId = useId();
  const valueId = useId();
  const contentId = useId();
  const keys = stableKeys(options);

  function close() {
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  }

  function choose(option: string) {
    if (value === undefined) setRequested(option);
    close();
    onSelect?.(option);
  }

  function focusOption(index: number) {
    if (!open) flushSync(() => setOpen(true));
    optionsRef.current[index]?.focus();
  }

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !root.current?.contains(event.target)
      )
        setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  if (!options.length || shown === undefined) return null;
  return (
    <div
      ref={root}
      className={cn("relative w-48 max-w-full", className)}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
          return;
        }
        const focused = optionsRef.current.findIndex(
          (node) => node === document.activeElement,
        );
        const current = Math.max(0, options.indexOf(shown));
        const from = focused >= 0 ? focused : current;
        const moves: Record<string, number> = {
          ArrowDown: open ? (from + 1) % options.length : current,
          ArrowUp: open
            ? (from + options.length - 1) % options.length
            : current,
          Home: 0,
          End: options.length - 1,
        };
        const next = moves[event.key];
        if (next === undefined) return;
        event.preventDefault();
        focusOption(next);
      }}
    >
      <span id={labelId} className="mb-1 block px-1 text-xs font-medium">
        {label}
      </span>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        aria-labelledby={labelId + " " + valueId}
        onClick={() => setOpen((previous) => !previous)}
        className={cn(
          panel,
          "group flex w-full cursor-pointer items-center justify-between gap-2 text-left",
        )}
      >
        <span id={valueId}>{shown}</span>
        <span className="shrink-0 group-aria-expanded:rotate-180 motion-safe:transition-transform motion-safe:duration-[360ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]">
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      </button>
      <div
        id={contentId}
        inert={!open}
        aria-hidden={!open}
        className={cn(
          "grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-[360ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-clip">
          <div className="pt-1.5 pb-1">
            <div className="rounded-lg border bg-popover p-1 text-popover-foreground shadow-sm">
              {options.map((opt, index) => (
                <button
                  key={keys[index]}
                  ref={(node) => {
                    optionsRef.current[index] = node;
                  }}
                  type="button"
                  aria-pressed={shown === opt}
                  className="flex min-h-8 w-full items-center justify-between rounded px-2 py-1 text-left text-xs outline-offset-[-2px] hover:bg-accent aria-pressed:bg-accent aria-pressed:text-primary"
                  onClick={() => choose(opt)}
                >
                  {opt}
                  <span aria-hidden="true">{shown === opt ? "✓" : ""}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
