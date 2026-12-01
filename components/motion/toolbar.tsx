// Ported from Kokonut UI (https://kokonutui.com/docs/navigation/toolbar).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { useState, type CSSProperties } from "react";
import { Bold, Italic, Underline } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

const formats = [
  { id: "bold", label: "Полужирный", Icon: Bold, style: { fontWeight: 750 } },
  {
    id: "italic",
    label: "Курсив",
    Icon: Italic,
    style: { fontStyle: "italic" as const },
  },
  {
    id: "underline",
    label: "Подчёркивание",
    Icon: Underline,
    style: { textDecoration: "underline" },
  },
] as const;

function withStyle(current: readonly string[], id: string) {
  return current.includes(id)
    ? current.filter((item) => item !== id)
    : [...current, id];
}

function previewStyle(selected: readonly string[]): CSSProperties {
  const style: CSSProperties = {
    fontWeight: 400,
    fontStyle: "normal",
    textDecoration: "none",
  };
  for (const item of formats) {
    if (selected.includes(item.id)) Object.assign(style, item.style);
  }
  return style;
}

export function Toolbar({
  className,
  text = "Форма",
  value,
  onChange,
}: {
  className?: string;
  text?: string;
  value?: readonly string[];
  onChange?: (styles: string[]) => void;
}) {
  const [internal, setInternal] = useState<string[]>([]);
  const selected = value ?? internal;
  function toggle(id: string) {
    const next = withStyle(value ?? internal, id);
    if (value === undefined) setInternal((current) => withStyle(current, id));
    onChange?.(next);
  }
  return (
    <div className={cn("grid justify-items-center gap-3", className)}>
      <span
        style={previewStyle(selected)}
        className="max-w-full px-3 pb-2 font-serif text-3xl"
      >
        {text}
      </span>
      <div
        role="group"
        aria-label="Формат текста"
        className={surfacePanel + " flex gap-1 p-1"}
      >
        {formats.map((item) => {
          const on = selected.includes(item.id);
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              className={
                "rounded-lg p-2 motion-safe:transition-transform motion-safe:hover:-translate-y-1 motion-safe:active:scale-90 " +
                (on ? "bg-primary text-primary-foreground" : "")
              }
              aria-pressed={on}
              title={item.label}
              onClick={() => toggle(item.id)}
            >
              <Icon aria-hidden size={16} />
              <span className="sr-only">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
