"use client";
import { cn } from "@/lib/utils";

import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
} from "react";
import { Heart, House, Layers, type LucideIcon } from "lucide-react";

type DockItem = { id?: string; label: string; icon: LucideIcon };

const defaults: DockItem[] = [
  { label: "Главная", icon: House },
  { label: "Слои", icon: Layers },
  { label: "Избранное", icon: Heart },
];

function itemId(item: DockItem) {
  return item.id ?? item.label;
}

function stableKeys(items: readonly DockItem[]) {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const base = itemId(item);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : base + "\0" + count;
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

export function SpringDock({
  className,
  items = defaults,
  value: valueProp,
  defaultValue,
  label = "Переключатель разделов",
  disabled = false,
  onChange,
}: {
  className?: string;
  items?: DockItem[];
  value?: string;
  defaultValue?: string;
  label?: string;
  disabled?: boolean;
  onChange?: (index: number) => void;
}) {
  const signature = items.map((item) => itemId(item)).join("\0");
  const [seen, setSeen] = useState(signature);
  const [internal, setInternal] = useState(
    defaultValue ?? (items[0] ? itemId(items[0]) : ""),
  );
  let stored = internal;
  if (seen !== signature) {
    const ids = items.map((item) => itemId(item));
    stored = ids.includes(internal)
      ? internal
      : defaultValue !== undefined && ids.includes(defaultValue)
        ? defaultValue
        : items[0]
          ? itemId(items[0])
          : "";
    setSeen(signature);
    setInternal(stored);
  }
  const value = valueProp ?? stored;
  const found = items.findIndex((item) => itemId(item) === value);
  const active = found < 0 ? 0 : found;
  const labelId = useId();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const pill = useRef<HTMLSpanElement>(null);
  const empty = useRef<HTMLSpanElement>(null);
  const held = useRef<HTMLElement | null>(null);
  const keys = stableKeys(items);
  useLayoutEffect(() => {
    if (!items.length) {
      const previous = held.current;
      if (previous && !previous.isConnected) empty.current?.focus();
      return;
    }
    placeIndicator(buttons.current[active] ?? null, pill.current);
  }, [active, items.length, signature]);

  function choose(next: number, focus = false) {
    if (disabled) return;
    const item = items[next];
    if (!item) return;
    if (valueProp === undefined) setInternal(itemId(item));
    onChange?.(next);
    if (focus) buttons.current[next]?.focus();
  }

  return (
    <div className={cn("grid w-fit max-w-full gap-1", className)}>
      <span id={labelId} className="px-1 text-xs font-medium">
        {label}
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        onFocusCapture={(event) => rememberFocus(event, held)}
        className="relative inline-flex items-center gap-1 rounded-2xl border border-foreground/10 bg-card p-1.5 shadow-sm"
      >
        {items.length === 0 ? (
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
              className="pointer-events-none absolute top-0 left-0 rounded-2xl bg-primary shadow-[inset_0_1px_1px_#ffffff30,0_2px_3px_#0002] motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
            />
            {items.map((item, index) => {
              const Icon = item.icon;
              const on = active === index;
              return (
                <button
                  type="button"
                  key={keys[index]}
                  ref={(node) => {
                    buttons.current[index] = node;
                  }}
                  disabled={disabled}
                  aria-pressed={on}
                  tabIndex={on ? 0 : -1}
                  title={item.label}
                  onClick={() => choose(index)}
                  onKeyDown={(event) => {
                    const moves: Record<string, number> = {
                      ArrowRight: (index + 1) % items.length,
                      ArrowLeft: (index + items.length - 1) % items.length,
                      Home: 0,
                      End: items.length - 1,
                    };
                    const next = moves[event.key];
                    if (next === undefined) return;
                    event.preventDefault();
                    choose(next, true);
                  }}
                  className="group relative z-10 flex h-10 cursor-pointer items-center justify-center overflow-hidden rounded-2xl px-3 disabled:cursor-default disabled:opacity-50"
                >
                  <span className="relative motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-active:scale-90">
                    <Icon
                      aria-hidden
                      className="size-[21px]"
                      strokeWidth={1.65}
                      color={
                        on
                          ? "var(--primary-foreground)"
                          : "var(--muted-foreground)"
                      }
                    />
                  </span>
                  <span
                    className={
                      "grid origin-left motion-safe:transition-opacity motion-safe:duration-300 " +
                      (on
                        ? "grid-cols-[1fr] opacity-100"
                        : "grid-cols-[0fr] opacity-0")
                    }
                  >
                    <span className="overflow-hidden">
                      <span className="block pl-1 text-xs font-medium whitespace-nowrap text-primary-foreground">
                        {item.label}
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
