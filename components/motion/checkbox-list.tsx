"use client";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

import { useState } from "react";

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
  value,
  defaultValue = [],
  onChange,
}: {
  className?: string;
  items?: Array<string | CheckboxItem>;
  value?: string[];
  defaultValue?: string[];
  onChange?: (items: string[]) => void;
}) {
  const [internal, setInternal] = useState<string[]>(defaultValue);
  const rows = toRows(items);
  const known = new Set(rows.map((row) => row.value));
  const selected = (value ?? internal).filter((entry) => known.has(entry));
  function commit(next: string[]) {
    if (value === undefined) setInternal(next);
    onChange?.(next);
  }
  return (
    <fieldset className={cn(surfacePanel + " grid min-w-44 gap-2", className)}>
      <legend className="rounded-full border bg-card px-2 font-mono text-[10px] tabular-nums">
        {selected.length} / {items.length}
      </legend>
      {rows.length === 0 ? (
        <p className="px-1.5 text-sm text-muted-foreground">Нет пунктов</p>
      ) : (
        rows.map((row) => {
          const checked = selected.includes(row.value);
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
                    ? selected.includes(row.value)
                      ? selected
                      : [...selected, row.value]
                    : selected.filter((entry) => entry !== row.value);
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
