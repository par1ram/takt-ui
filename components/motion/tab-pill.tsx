"use client";
import { cn } from "@/lib/utils";

import { useId, useLayoutEffect, useRef, useState } from "react";

function placePill(list: HTMLElement, pill: HTMLElement, index: number) {
  const tab = list.querySelectorAll<HTMLElement>('[role="tab"]')[index];
  if (!tab) return;
  const width = tab.offsetWidth;
  const height = tab.offsetHeight;
  const left = tab.offsetLeft;
  const top = tab.offsetTop;
  if (!width || !height) return;
  pill.style.width = width + "px";
  pill.style.height = height + "px";
  pill.style.transform = "translate(" + left + "px," + top + "px)";
  pill.style.opacity = "1";
}

export function TabPill({
  className,
  options = ["Обзор", "Файлы", "Команда"],
  defaultValue = 0,
  value: valueProp,
  onChange,
  panels = ["Последние изменения", "Файлы проекта", "Участники проекта"],
}: {
  className?: string;
  options?: string[];
  defaultValue?: number;
  value?: number;
  onChange?: (index: number) => void;
  panels?: string[];
}) {
  const optionsKey = options.join("\0");
  const [seen, setSeen] = useState(optionsKey);
  const [internal, setInternal] = useState(defaultValue);
  const stored = seen === optionsKey ? internal : defaultValue;
  if (seen !== optionsKey) {
    setSeen(optionsKey);
    setInternal(defaultValue);
  }
  const value = valueProp ?? stored;
  const index = options.length
    ? Math.max(0, Math.min(Number.isInteger(value) ? value : 0, options.length - 1))
    : 0;
  function select(next: number) {
    if (valueProp === undefined) setInternal(next);
    onChange?.(next);
  }
  const id = useId().replace(/:/g, "");
  const listRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  useLayoutEffect(() => {
    if (!options.length) {
      if (held.current) rootRef.current?.focus();
      return;
    }
    const list = listRef.current;
    const pill = pillRef.current;
    if (!list || !pill) return;
    const place = () => placePill(list, pill, index);
    place();
    if (typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }, [index, options.length, optionsKey]);
  return (
    <div
      ref={rootRef}
      onFocus={() => {
        held.current = true;
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && !event.currentTarget.contains(next)) held.current = false;
      }}
      tabIndex={options.length ? undefined : 0}
      role={options.length ? undefined : "status"}
      className={cn(
        options.length ? "grid min-w-0 max-w-full gap-3" : "text-sm text-muted-foreground",
        className,
      )}
    >
      {options.length === 0 ? "Вариантов нет" : (
        <>
          <div
            ref={listRef}
            role="tablist"
            aria-label="Вкладки"
            className="relative flex w-fit max-w-full items-center overflow-x-auto rounded-full border border-foreground/10 bg-muted p-1 shadow-inner [scrollbar-width:none]"
          >
            <span
              ref={pillRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 rounded-full bg-primary opacity-0 shadow-sm motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
            />
            {options.map((opt, i) => (
              <button
                key={opt + "\0" + i}
                type="button"
                role="tab"
                id={id + "-tab-" + i}
                aria-selected={i === index}
                aria-controls={id + "-panel"}
                tabIndex={i === index ? 0 : -1}
                onKeyDown={(event) => {
                  const next = (
                    {
                      ArrowRight: (i + 1) % options.length,
                      ArrowLeft: (i + options.length - 1) % options.length,
                      Home: 0,
                      End: options.length - 1,
                    } as Record<string, number>
                  )[event.key];
                  if (next === undefined) return;
                  event.preventDefault();
                  select(next);
                  document.getElementById(id + "-tab-" + next)?.focus();
                }}
                onClick={() => select(i)}
                className="relative z-10 min-h-9 shrink-0 cursor-pointer rounded-full px-3 text-xs font-medium whitespace-nowrap"
              >
                <span className={i === index ? "text-primary-foreground" : "text-foreground/75"}>
                  {opt}
                </span>
              </button>
            ))}
          </div>
          <div
            className="min-h-6 px-2 py-1 text-xs text-muted-foreground"
            id={id + "-panel"}
            role="tabpanel"
            aria-labelledby={id + "-tab-" + index}
          >
            {panels[index] ?? options[index]}
          </div>
        </>
      )}
    </div>
  );
}
