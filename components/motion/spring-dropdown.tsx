"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent } from "react";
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

function rememberFocus(
  event: FocusEvent<HTMLElement>,
  slot: { current: HTMLElement | null },
) {
  if (event.target instanceof HTMLElement) slot.current = event.target;
}

export function SpringDropdown({
  className,
  options = ["В работе", "На проверке", "Готово"],
  value: valueProp,
  defaultValue,
  label = "Статус",
  disabled = false,
  onSelect,
}: {
  className?: string;
  options?: string[];
  value?: string;
  defaultValue?: string;
  label?: string;
  disabled?: boolean;
  onSelect?: (value: string) => void;
}) {
  const signature = options.join("\0");
  const [seen, setSeen] = useState(signature);
  const [requested, setRequested] = useState(defaultValue ?? options[0] ?? "");
  const [open, setOpen] = useState(false);
  let stored = requested;
  if (seen !== signature) {
    stored = options.includes(requested)
      ? requested
      : defaultValue !== undefined && options.includes(defaultValue)
        ? defaultValue
        : (options[0] ?? "");
    setSeen(signature);
    setRequested(stored);
    if (!options.length) setOpen(false);
  }
  const value = valueProp ?? stored;
  const shown = options.includes(value) ? value : (options[0] ?? "");
  const trigger = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const empty = useRef<HTMLParagraphElement>(null);
  const held = useRef<HTMLElement | null>(null);
  const labelId = useId();
  const valueId = useId();
  const contentId = useId();
  const keys = stableKeys(options);
  useLayoutEffect(() => {
    if (options.length) return;
    const previous = held.current;
    if (previous && !previous.isConnected) empty.current?.focus();
  }, [options.length, signature]);

  function close() {
    trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  }

  function choose(option: string) {
    if (disabled) return;
    if (valueProp === undefined) setRequested(option);
    close();
    onSelect?.(option);
  }

  function focusOption(index: number) {
    if (!options.length || disabled) return;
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

  return (
    <div
      ref={root}
      className={cn("relative w-48 max-w-full", className)}
      onFocusCapture={(event) => rememberFocus(event, held)}
      onKeyDown={(event) => {
        if (!options.length || disabled) return;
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
      {options.length === 0 ? (
        <p
          ref={empty}
          tabIndex={0}
          role="status"
          className="rounded-lg border px-3 py-2 text-xs text-muted-foreground"
        >
          Вариантов нет
        </p>
      ) : (
        <>
          <button
            ref={trigger}
            type="button"
            disabled={disabled}
            aria-expanded={open}
            aria-controls={contentId}
            aria-labelledby={labelId + " " + valueId}
            onClick={() => setOpen((previous) => !previous)}
            className={cn(
              panel,
              "group flex w-full cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-default disabled:opacity-50",
            )}
          >
            <span id={valueId}>{shown}</span>
            <span className="shrink-0 group-aria-expanded:rotate-180 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none">
              <ChevronDown size={15} aria-hidden="true" />
            </span>
          </button>
          <div
            id={contentId}
            data-spring-panel=""
            inert={!open}
            aria-hidden={!open}
            className={cn(
              "absolute inset-x-0 top-full z-10 origin-top pt-1.5 motion-safe:transition-[transform,opacity] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none",
              open
                ? "scale-y-100 opacity-100"
                : "pointer-events-none scale-y-0 opacity-0",
            )}
          >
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
        </>
      )}
    </div>
  );
}
