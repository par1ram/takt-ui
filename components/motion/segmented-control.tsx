"use client";
import { cn } from "@/lib/utils";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
} from "react";

function stableKeys(labels: readonly string[]) {
  const seen = new Map<string, number>();
  return labels.map((label) => {
    const count = seen.get(label) ?? 0;
    seen.set(label, count + 1);
    return count === 0 ? label : label + "\0" + count;
  });
}

function placeIndicator(button: HTMLElement | null, pill: HTMLElement | null) {
  if (!button || !pill) return;
  pill.style.width = button.offsetWidth + "px";
  pill.style.height = button.offsetHeight + "px";
  pill.style.transform =
    "translate(" + button.offsetLeft + "px," + button.offsetTop + "px)";
}

function rememberFocus(
  event: FocusEvent<HTMLElement>,
  slot: { current: HTMLElement | null },
) {
  if (event.target instanceof HTMLElement) slot.current = event.target;
}

export function SegmentedControl({
  className,
  options = ["День", "Неделя", "Месяц"],
  value: valueProp,
  defaultValue,
  label = "Период",
  disabled = false,
  onChange,
}: {
  className?: string;
  options?: string[];
  value?: string;
  defaultValue?: string;
  label?: string;
  disabled?: boolean;
  onChange?: (index: number) => void;
}) {
  const signature = options.join("\0");
  const [seen, setSeen] = useState(signature);
  const [internal, setInternal] = useState(defaultValue ?? options[0] ?? "");
  let stored = internal;
  if (seen !== signature) {
    stored = options.includes(internal)
      ? internal
      : defaultValue !== undefined && options.includes(defaultValue)
        ? defaultValue
        : (options[0] ?? "");
    setSeen(signature);
    setInternal(stored);
  }
  const value = valueProp ?? stored;
  const found = options.indexOf(value);
  const index = found < 0 ? 0 : found;
  const labelId = useId();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const pill = useRef<HTMLSpanElement>(null);
  const group = useRef<HTMLDivElement>(null);
  const empty = useRef<HTMLSpanElement>(null);
  const held = useRef<HTMLElement | null>(null);
  const keys = stableKeys(options);
  useLayoutEffect(() => {
    if (!options.length) {
      const previous = held.current;
      if (previous && !previous.isConnected) empty.current?.focus();
      return;
    }
    placeIndicator(buttons.current[index] ?? null, pill.current);
  }, [index, options.length, signature]);

  function choose(next: number, focus = false) {
    if (disabled) return;
    const option = options[next];
    if (option === undefined) return;
    if (valueProp === undefined) setInternal(option);
    onChange?.(next);
    if (focus) buttons.current[next]?.focus();
  }

  return (
    <div className={cn("grid min-w-0 max-w-full gap-2", className)}>
      <span id={labelId} className="text-xs font-medium">
        {label}
      </span>
      <div
        ref={group}
        role="group"
        aria-labelledby={labelId}
        onFocusCapture={(event) => rememberFocus(event, held)}
        className="relative flex w-fit max-w-full items-center overflow-x-auto rounded-2xl border border-foreground/10 bg-muted p-1 [scrollbar-width:none]"
      >
        {options.length === 0 ? (
          <span
            ref={empty}
            tabIndex={0}
            role="status"
            className="px-3 py-2 text-xs text-muted-foreground"
          >
            Вариантов нет
          </span>
        ) : (
          <>
            <span
              aria-hidden="true"
              ref={pill}
              data-indicator=""
              className="pointer-events-none absolute top-0 left-0 rounded-xl border border-foreground/10 bg-card shadow-sm motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
            />
            {options.map((opt, i) => (
              <button
                key={keys[i]}
                ref={(node) => {
                  buttons.current[i] = node;
                }}
                type="button"
                disabled={disabled}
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
                className="relative z-10 min-h-9 shrink-0 cursor-pointer rounded-xl px-4 text-xs font-medium whitespace-nowrap disabled:cursor-default disabled:opacity-50"
              >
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
          </>
        )}
      </div>
    </div>
  );
}
