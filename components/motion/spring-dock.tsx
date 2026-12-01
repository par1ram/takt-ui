"use client";
import { cn } from "@/lib/utils";

import { useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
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

export function SpringDock({
  className,
  items = defaults,
  value,
  defaultValue,
  label = "Переключатель разделов",
  onChange,
}: {
  className?: string;
  items?: DockItem[];
  value?: string;
  defaultValue?: string;
  label?: string;
  onChange?: (index: number) => void;
}) {
  const [requested, setRequested] = useState(
    defaultValue ?? (items[0] ? itemId(items[0]) : ""),
  );
  const selected = value ?? requested;
  const found = items.findIndex((item) => itemId(item) === selected);
  const active = found < 0 ? 0 : found;
  const id = useId();
  const reduced = useReducedMotion();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const keys = stableKeys(items);
  if (!items.length) return null;

  function choose(next: number, focus = false) {
    const item = items[next];
    if (!item) return;
    if (value === undefined) setRequested(itemId(item));
    onChange?.(next);
    if (focus) buttons.current[next]?.focus();
  }

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex items-center gap-1 rounded-2xl border border-foreground/10 bg-card p-1.5 shadow-sm",
        className,
      )}
    >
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
            aria-label={item.label}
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
            className="group relative flex h-10 cursor-pointer items-center justify-center overflow-hidden rounded-2xl px-3"
          >
            {on ? (
              <motion.span
                aria-hidden
                layoutId={reduced ? undefined : id}
                className="absolute inset-0 rounded-2xl bg-primary shadow-[inset_0_1px_1px_#ffffff30,0_2px_3px_#0002]"
                transition={
                  reduced
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 410, damping: 27 }
                }
              />
            ) : null}
            <span className="relative motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-active:scale-90">
              <Icon
                aria-hidden
                className="size-[21px]"
                strokeWidth={1.65}
                color={
                  on ? "var(--primary-foreground)" : "var(--muted-foreground)"
                }
              />
            </span>
            <span
              aria-hidden
              className={
                "grid motion-safe:transition-[grid-template-columns,opacity] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.22,1,.36,1)] " +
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
    </div>
  );
}
