// Ported from Kokonut UI (https://kokonutui.com/docs/inputs/wheel-picker).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

const optionHeight = 32;

function optionKeys(items: readonly string[]) {
  const seen = new Map<string, number>();
  return items.map((label) => {
    const count = seen.get(label) ?? 0;
    seen.set(label, count + 1);
    return count === 0 ? label : label + "\0" + count;
  });
}

function optionNode(root: ParentNode, index: number) {
  const node = root.querySelectorAll("button").item(index);
  return node instanceof HTMLButtonElement ? node : null;
}

function clampIndex(index: number, count: number) {
  if (count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, index));
}

function keyIndex(key: string, index: number, count: number) {
  switch (key) {
    case "ArrowDown":
      return Math.min(count - 1, index + 1);
    case "ArrowUp":
      return Math.max(0, index - 1);
    case "Home":
      return 0;
    case "End":
      return Math.max(0, count - 1);
    default:
      return undefined;
  }
}

export function WheelPicker({
  className,
  items = ["08:00", "09:00", "10:00", "11:00", "12:00"],
  label = "Время",
  value,
  defaultIndex = 0,
  onChange,
}: {
  className?: string;
  items?: readonly string[];
  label?: string;
  value?: string;
  defaultIndex?: number;
  onChange?: (value: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const empty = useRef<HTMLParagraphElement>(null);
  const held = useRef(false);
  const [internalIndex, setInternalIndex] = useState(defaultIndex);
  const keys = optionKeys(items);
  const signature = items.join("\0");
  const stored = clampIndex(internalIndex, items.length);
  const found = value === undefined ? -1 : items.indexOf(value);
  const active =
    value === undefined
      ? stored
      : items[stored] === value
        ? stored
        : found === -1
          ? stored
          : found;

  function select(index: number) {
    if (!items.length || index === active || items[index] === undefined) return;
    setInternalIndex(index);
    onChange?.(items[index]);
  }
  function optionAt(index: number) {
    const root = ref.current;
    return root ? optionNode(root, index) : null;
  }
  function focusOption(index: number) {
    const root = ref.current;
    const option = optionAt(index);
    if (!root || !option) return;
    const top = index * (option.offsetHeight || optionHeight);
    if (Math.abs(root.scrollTop - top) > 1) root.scrollTop = top;
    select(index);
  }
  useLayoutEffect(() => {
    if (!items.length) {
      if (held.current) empty.current?.focus();
      return;
    }
    const root = ref.current;
    if (!root) return;
    const option = optionNode(root, active);
    if (!option) return;
    const top = active * (option.offsetHeight || optionHeight);
    if (Math.abs(root.scrollTop - top) > 1) root.scrollTop = top;
    if (root.contains(document.activeElement) && document.activeElement !== option)
      option.focus({ preventScroll: true });
  }, [active, signature, items.length]);
  return (
    <div
      className={cn(
        surfacePanel + " relative w-36 overflow-hidden p-0",
        className,
      )}
      onFocus={() => {
        held.current = true;
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || event.currentTarget.contains(next)) return;
        held.current = false;
      }}
    >
      {items.length === 0 ? (
        <p
          ref={empty}
          tabIndex={0}
          role="status"
          className="p-3 text-center text-sm text-muted-foreground"
        >
          Вариантов нет
        </p>
      ) : null}
      {items.length === 0 ? null : (
      <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-2 top-8 h-8 rounded-md border border-foreground/10 bg-muted"
      />
      <div
        ref={ref}
        role="group"
        aria-label={label}
        className="relative h-24 snap-y snap-mandatory overflow-y-auto overscroll-contain py-8 text-center [scrollbar-width:none]"
        onScroll={(event) => {
          const root = event.currentTarget;
          const height = root.querySelector("button")?.offsetHeight || optionHeight;
          const index = clampIndex(Math.round(root.scrollTop / height), items.length);
          const option = optionNode(root, index);
          if (
            option &&
            root.contains(document.activeElement) &&
            document.activeElement !== option
          )
            option.focus({ preventScroll: true });
          select(index);
        }}
      >
        {items.map((item, index) => (
          <button
            type="button"
            key={keys[index]}
            aria-pressed={active === index}
            tabIndex={active === index ? 0 : -1}
            className={
              "block h-8 w-full snap-center text-sm " +
              (active === index
                ? "font-semibold tracking-wide"
                : "scale-95 text-muted-foreground")
            }
            onKeyDown={(event) => {
              const next = keyIndex(event.key, index, items.length);
              if (next === undefined) return;
              event.preventDefault();
              optionAt(next)?.focus({ preventScroll: true });
            }}
            onFocus={() => focusOption(index)}
            onClick={() => focusOption(index)}
          >
            {item}
          </button>
        ))}
      </div>
      </>
      )}
    </div>
  );
}
