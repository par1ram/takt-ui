// Ported from Kokonut UI (https://kokonutui.com/docs/navigation/toolbar).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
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

const emptyStyles: string[] = [];

type ToolbarKey =
  | "ArrowLeft"
  | "ArrowRight"
  | "ArrowUp"
  | "ArrowDown"
  | "Home"
  | "End";

function isToolbarKey(key: string): key is ToolbarKey {
  switch (key) {
    case "ArrowLeft":
    case "ArrowRight":
    case "ArrowUp":
    case "ArrowDown":
    case "Home":
    case "End":
      return true;
    default:
      return false;
  }
}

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

function styleKey(styles: readonly string[]) {
  return styles.join("\0");
}

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  if (!isToolbarKey(event.key)) return;
  const buttons = [...event.currentTarget.querySelectorAll("button")].filter(
    (node): node is HTMLButtonElement => node instanceof HTMLButtonElement,
  );
  if (buttons.length === 0) return;
  const current = buttons.findIndex(
    (button) => button === document.activeElement,
  );
  let next = current;
  switch (event.key) {
    case "ArrowLeft":
    case "ArrowUp":
      next = current <= 0 ? buttons.length - 1 : current - 1;
      break;
    case "ArrowRight":
    case "ArrowDown":
      next = current < 0 || current >= buttons.length - 1 ? 0 : current + 1;
      break;
    case "Home":
      next = 0;
      break;
    case "End":
      next = buttons.length - 1;
      break;
    default: {
      const unreachable: never = event.key;
      return unreachable;
    }
  }
  event.preventDefault();
  buttons[next]?.focus();
}

export function Toolbar({
  className,
  text = "Форма",
  value: valueProp,
  defaultValue = emptyStyles,
  onChange,
}: {
  className?: string;
  text?: string;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (styles: string[]) => void;
}) {
  const [internal, setInternal] = useState<string[]>(() => [
    ...(valueProp ?? defaultValue),
  ]);
  const valueKey = valueProp === undefined ? null : styleKey(valueProp);
  const defaultKey = styleKey(defaultValue);
  const [seenValue, setSeenValue] = useState(valueKey);
  const [seenDefault, setSeenDefault] = useState(defaultKey);
  const pending = useRef<string[] | null>(null);
  useEffect(() => {
    pending.current = null;
  });
  if (valueProp !== undefined && seenValue !== valueKey) {
    setSeenValue(valueKey);
    setInternal([...valueProp]);
  }
  if (valueProp === undefined && seenDefault !== defaultKey) {
    setSeenDefault(defaultKey);
    setInternal([...defaultValue]);
  }
  const value = valueProp ?? internal;
  function toggle(id: string) {
    const base = pending.current ?? value;
    const next = withStyle(base, id);
    pending.current = next;
    if (valueProp === undefined) setInternal(next);
    onChange?.(next);
  }
  const sample = text.trim() ? text : "Форма";
  return (
    <div className={cn("grid justify-items-center gap-3", className)}>
      <span
        style={previewStyle(value)}
        className="max-w-full px-3 pb-2 font-serif text-3xl"
      >
        {sample}
      </span>
      <div
        role="group"
        aria-label="Формат текста"
        className={surfacePanel + " flex gap-1 p-1"}
        onKeyDown={moveFocus}
      >
        {formats.map((item) => {
          const on = value.includes(item.id);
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
