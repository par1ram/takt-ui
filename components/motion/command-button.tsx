// Ported from Kokonut UI (https://kokonutui.com/docs/buttons/command-button).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel } from "@/lib/takt-surface";

type Binding = { press: () => void; release: () => void };

function settle(
  action: (() => void | Promise<void>) | undefined,
  commit: () => void,
) {
  let result: void | Promise<void>;
  try {
    result = action?.();
  } catch {
    return;
  }
  if (result && typeof result.then === "function") {
    void result.then(commit, () => undefined);
    return;
  }
  commit();
}

const bindings = new Set<Binding>();
let onKeyDown: ((event: KeyboardEvent) => void) | null = null;
let onKeyUp: (() => void) | null = null;
let onBlur: (() => void) | null = null;

function isCommandShortcut(event: KeyboardEvent) {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.shiftKey ||
    !(event.metaKey || event.ctrlKey) ||
    event.key !== "Enter"
  )
    return false;
  if (
    document.querySelector('[role="dialog"]:is(:not([popover]), :popover-open), dialog[open]') ||
    (event.target instanceof HTMLElement &&
      event.target.closest("input, textarea, [contenteditable=true]"))
  )
    return false;
  return true;
}

function ensureShortcutListener() {
  if (onKeyDown || typeof window === "undefined") return;
  onKeyDown = (event: KeyboardEvent) => {
    if (!isCommandShortcut(event)) return;
    const [binding] = bindings;
    if (!binding) return;
    event.preventDefault();
    if (!event.repeat) binding.press();
  };
  onKeyUp = () => {
    for (const binding of bindings) binding.release();
  };
  onBlur = onKeyUp;
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
}

function syncShortcutListener() {
  if (bindings.size > 0) {
    ensureShortcutListener();
    return;
  }
  if (!onKeyDown || typeof window === "undefined") return;
  window.removeEventListener("keydown", onKeyDown);
  if (onKeyUp) window.removeEventListener("keyup", onKeyUp);
  if (onBlur) window.removeEventListener("blur", onBlur);
  onKeyDown = null;
  onKeyUp = null;
  onBlur = null;
}

export function CommandButton({
  className,
  label = "Запустить",
  shortcut = true,
  onExecute,
}: {
  className?: string;
  label?: string;
  shortcut?: boolean;
  onExecute?: () => void | Promise<void>;
}) {
  const onExecuteRef = useRef(onExecute);
  const [count, setCount] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    onExecuteRef.current = onExecute;
  }, [onExecute]);
  function commit() {
    setCount((current) => current + 1);
  }
  useEffect(() => {
    if (!shortcut) return;
    const binding: Binding = {
      press: () => {
        setHeld(true);
        settle(onExecuteRef.current, () => setCount((current) => current + 1));
      },
      release: () => setHeld(false),
    };
    bindings.add(binding);
    syncShortcutListener();
    return () => {
      bindings.delete(binding);
      syncShortcutListener();
    };
  }, [shortcut]);
  return (
    <button
      type="button"
      aria-keyshortcuts={shortcut ? "Meta+Enter Control+Enter" : undefined}
      title={shortcut ? "⌘ / Ctrl + Enter" : undefined}
      data-held={held}
      onClick={() => settle(onExecute, commit)}
      className={cn(
        panel + " group inline-flex items-center gap-2.5 py-2.5",
        className,
      )}
    >
      <span
        key={count}
        className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground motion-safe:animate-in motion-safe:zoom-in-75"
      >
        {count ? <Check size={15} /> : <Terminal size={15} />}
      </span>
      <span className="font-medium">{label}</span>
      {shortcut ? (
        <kbd
          aria-hidden
          className="rounded-md border border-foreground/15 border-b-2 bg-muted px-2 py-1 font-mono text-[11px] text-foreground/75 group-active:border-b group-data-[held=true]:border-b motion-safe:transition-transform motion-safe:group-active:translate-y-px motion-safe:group-data-[held=true]:translate-y-px"
        >
          ⌘/Ctrl ↵
        </kbd>
      ) : null}
      <output
        aria-label="Число запусков"
        className="min-w-3 font-mono text-[10px] tabular-nums text-muted-foreground"
      >
        {count}
      </output>
    </button>
  );
}
