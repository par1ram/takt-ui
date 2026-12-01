"use client";
import { cn } from "@/lib/utils";
import {
  panel as surfacePanel,
  secondary as surfaceSecondary,
} from "@/lib/takt-surface";

import { useLayoutEffect, useRef, useState } from "react";

export function GhostSuggestion({
  className,
  options = ["Собрать каталог", "Создать макет", "Открыть файл"],
  value: valueProp,
  defaultValue = "",
  onChange,
}: {
  className?: string;
  options?: string[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const value = valueProp ?? internal;
  const [dismissed, setDismissed] = useState(false);
  const [atEnd, setAtEnd] = useState(true);
  const field = useRef<HTMLInputElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const match =
    !dismissed &&
    atEnd &&
    value.length > 0 &&
    options.find(
      (option) =>
        option.toLowerCase().startsWith(value.toLowerCase()) &&
        option.toLowerCase() !== value.toLowerCase(),
    );
  function update(next: string) {
    if (valueProp === undefined) setInternal(next);
    setDismissed(false);
    onChange?.(next);
  }
  function track(node: HTMLInputElement) {
    setAtEnd(
      node.selectionStart === node.value.length &&
        node.selectionEnd === node.value.length,
    );
    if (ghost.current) ghost.current.scrollLeft = node.scrollLeft;
  }
  useLayoutEffect(() => {
    const node = field.current;
    const layer = ghost.current;
    if (!node || !layer) return;
    layer.scrollLeft = node.scrollLeft;
  }, [value, match]);
  return (
    <div
      className={cn(surfacePanel + " grid w-64 max-w-full gap-2", className)}
    >
      <label className="relative flex min-h-11 items-center rounded-lg border border-foreground/15 bg-background px-3 text-sm focus-within:border-foreground/50">
        <span
          ref={ghost}
          aria-hidden
          className="pointer-events-none absolute inset-x-3 overflow-hidden whitespace-pre text-muted-foreground"
        >
          <span className="invisible">{value}</span>
          {match ? match.slice(value.length) : ""}
        </span>
        <input
          ref={field}
          aria-label={match ? "Автодополнение, " + match : "Автодополнение"}
          aria-autocomplete="inline"
          spellCheck={false}
          autoComplete="off"
          placeholder="Начните ввод…"
          onSelect={(event) => track(event.currentTarget)}
          onScroll={(event) => track(event.currentTarget)}
          className="relative w-full min-w-0 bg-transparent caret-foreground outline-none! selection:bg-primary/20"
          value={value}
          onChange={(event) => {
            update(event.target.value);
            track(event.target);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;

            if (event.key === "Escape") {
              setDismissed(true);
              return;
            }
            if (
              (event.key === "ArrowRight" ||
                (event.key === "Tab" && !event.shiftKey && value.length > 0)) &&
              match &&
              event.currentTarget.selectionStart === value.length
            ) {
              event.preventDefault();
              update(match);
            }
          }}
        />
      </label>
      <button
        type="button"
        className={surfaceSecondary}
        disabled={!match}
        onClick={() => match && update(match)}
      >
        Принять{" "}
        <kbd className="ml-1 rounded border bg-muted px-1 font-mono text-[9px]">
          Tab
        </kbd>
      </button>
    </div>
  );
}
