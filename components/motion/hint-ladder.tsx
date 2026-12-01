"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Lightbulb, Plus, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel, secondary } from "@/lib/takt-surface";

const hints = [
  "Сравните длину строк UI-7 и UI-42.",
  "Посмотрите, сколько цифр допускает [0-9].",
  "В шаблоне [a-z]+ знак + разрешает несколько букв подряд.",
];

function hintKey(items: string[], hint: string, index: number) {
  return items.indexOf(hint) === items.lastIndexOf(hint)
    ? hint
    : hint + "\n" + index;
}

export function HintLadder({
  items = hints,
  count: countProp,
  defaultCount = 0,
  onCountChange,
  onReveal,
  onHide,
  className,
  title = "Подсказки",
  emptyLabel = "Нет подсказок",
  revealLabel = "Открыть подсказку",
  moreLabel = "Ещё подсказка",
  hideLabel = "Скрыть подсказки",
}: {
  items?: string[];
  count?: number;
  defaultCount?: number;
  onCountChange?: (count: number) => void;
  onReveal?: (index: number) => void;
  onHide?: () => void;
  className?: string;
  title?: string;
  emptyLabel?: string;
  revealLabel?: string;
  moreLabel?: string;
  hideLabel?: string;
}) {
  const [uncontrolled, setUncontrolled] = useState(defaultCount);
  const signature = JSON.stringify(items);
  const [source, setSource] = useState(signature);
  const titleId = useId();
  const listId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const previousTotal = useRef(items.length);
  if (source !== signature) {
    setSource(signature);
    if (countProp === undefined) setUncontrolled(0);
  }
  const requested = countProp ?? uncontrolled;
  const total = items.length;
  const shown = total === 0 ? 0 : Math.min(total, Math.max(0, requested));
  useEffect(() => {
    const previous = previousTotal.current;
    previousTotal.current = total;
    if (previous === 0 || total > 0) return;
    const section = sectionRef.current;
    if (!section) return;
    const active = document.activeElement;
    if (
      active === null ||
      active === document.body ||
      section.contains(active)
    ) {
      section.focus();
    }
  }, [total]);
  function setCount(next: number) {
    const clamped = total === 0 ? 0 : Math.min(total, Math.max(0, next));
    if (countProp === undefined) setUncontrolled(clamped);
    onCountChange?.(clamped);
  }
  return (
    <section
      ref={sectionRef}
      aria-labelledby={titleId}
      tabIndex={total === 0 ? 0 : undefined}
      className={cn(panel, "grid w-72 max-w-full gap-3", className)}
    >
      <header className="flex items-center gap-2">
        <Lightbulb size={16} />
        <strong id={titleId}>{title}</strong>
        {total > 0 ? (
          <output className="ml-auto font-mono text-xs">
            {shown} / {total}
          </output>
        ) : null}
      </header>
      {total === 0 ? (
        <p className="text-xs text-muted-foreground">{emptyLabel}</p>
      ) : (
        <>
          <div aria-hidden className="flex gap-1">
            {items.map((hint, i) => (
              <i
                key={hintKey(items, hint, i)}
                className={cn(
                  "h-1 flex-1 rounded-full motion-safe:transition-colors",
                  i < shown ? "bg-primary" : "bg-muted",
                )}
              />
            ))}
          </div>
          <ol
            id={listId}
            aria-live="polite"
            className="grid gap-2 empty:hidden"
          >
            {items.slice(0, shown).map((hint, i) => (
              <li
                key={hintKey(items, hint, i)}
                className="flex items-baseline gap-3 text-xs leading-relaxed motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
              >
                <span className="font-mono text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {hint}
              </li>
            ))}
          </ol>
          {shown < total ? (
            <button
              type="button"
              aria-controls={listId}
              className={secondary}
              onClick={() => {
                setCount(shown + 1);
                onReveal?.(shown);
              }}
            >
              <Plus size={14} />
              {shown > 0 ? moreLabel : revealLabel}
            </button>
          ) : (
            <button
              type="button"
              className={secondary}
              onClick={() => {
                setCount(0);
                onHide?.();
              }}
            >
              <RotateCcw size={13} />
              {hideLabel}
            </button>
          )}
        </>
      )}
    </section>
  );
}
