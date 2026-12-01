"use client";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

import { useLayoutEffect, useRef, useState } from "react";

export type CheckboxItem = {
  id: string;
  label: string;
};

const defaultItems = ["Макет", "Прототип", "Проверка"];

type Row = {
  key: string;
  value: string;
  label: string;
};

function isCheckboxItem(item: string | CheckboxItem): item is CheckboxItem {
  return typeof item !== "string";
}

function toRows(items: Array<string | CheckboxItem>): Row[] {
  return items.map((item, index) => {
    if (isCheckboxItem(item)) {
      return { key: item.id, value: item.id, label: item.label };
    }
    return { key: "index:" + index, value: item, label: item };
  });
}

export function CheckboxList({
  className,
  items = defaultItems,
  value: valueProp,
  defaultValue = [],
  onChange,
}: {
  className?: string;
  items?: Array<string | CheckboxItem>;
  value?: string[];
  defaultValue?: string[];
  onChange?: (items: string[]) => void;
}) {
  const rows = toRows(items);
  const itemsKey = rows.map((row) => row.key + "\0" + row.label).join("\n");
  const [seen, setSeen] = useState(itemsKey);
  const [internal, setInternal] = useState<string[]>(defaultValue);
  const root = useRef<HTMLFieldSetElement>(null);
  const empty = useRef<HTMLParagraphElement>(null);
  const inside = useRef(false);
  if (seen !== itemsKey) {
    setSeen(itemsKey);
    setInternal(defaultValue);
  }
  const known = new Set(rows.map((row) => row.value));
  const value = (valueProp ?? internal).filter((entry) => known.has(entry));
  useLayoutEffect(() => {
    if (rows.length !== 0 || !inside.current) return;
    empty.current?.focus();
  }, [rows.length]);
  function commit(next: string[]) {
    if (valueProp === undefined) setInternal(next);
    onChange?.(next);
  }
  return (
    <fieldset
      ref={root}
      className={cn(surfacePanel + " grid min-w-44 gap-2", className)}
      onFocusCapture={() => {
        inside.current = true;
      }}
      onBlurCapture={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        if (rows.length === 0) return;
        inside.current = false;
      }}
    >
      <legend className="rounded-full border bg-card px-2 font-mono text-[10px] tabular-nums">
        {value.length} / {items.length}
      </legend>
      {rows.length === 0 ? (
        <p
          ref={empty}
          tabIndex={0}
          role="status"
          className="px-1.5 text-sm text-muted-foreground outline-none"
        >
          Нет пунктов
        </p>
      ) : (
        rows.map((row) => {
          const checked = value.includes(row.value);
          return (
            <label
              key={row.key}
              className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-lg px-1.5 hover:bg-muted"
            >
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={checked}
                onChange={(event) => {
                  const next = event.target.checked
                    ? value.includes(row.value)
                      ? value
                      : [...value, row.value]
                    : value.filter((entry) => entry !== row.value);
                  commit(next);
                }}
              />
              <span className={checked ? "text-muted-foreground line-through" : ""}>
                {row.label}
              </span>
            </label>
          );
        })
      )}
    </fieldset>
  );
}
