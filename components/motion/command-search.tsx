"use client";
import { cn } from "@/lib/utils";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Search } from "lucide-react";

const subscribePlatform = () => () => {};
const platformKey = () =>
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform) ? "⌘" : "Ctrl";
const defaultKey = () => "Ctrl";

type SearchPhase = "idle" | "pending" | "error";

function phaseLabel(phase: SearchPhase) {
  switch (phase) {
    case "idle":
    case "pending":
      return null;
    case "error":
      return "Ошибка";
    default: {
      const exhaustive: never = phase;
      return exhaustive;
    }
  }
}

export function CommandSearch({
  className,
  label = "Поиск",
  placeholder = "Найти в проекте",
  value: valueProp,
  defaultValue = "",
  onChange,
  onSearch,
  shortcut = true,
}: {
  className?: string;
  label?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (query: string) => void;
  onSearch?: (query: string) => void | Promise<void>;
  shortcut?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [internal, setInternal] = useState(defaultValue);
  const [lastQuery, setLastQuery] = useState("");
  const [phase, setPhase] = useState<SearchPhase>("idle");
  const value = valueProp ?? internal;
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLFormElement>(null);
  const pending = useRef(false);
  const fieldId = useId();
  const labelId = useId();
  const modifier = useSyncExternalStore(
    subscribePlatform,
    platformKey,
    defaultKey,
  );
  const composing = useRef(false);
  const ignoreSubmit = useRef(false);
  const status = phaseLabel(phase);

  useEffect(() => {
    if (!shortcut) return;
    function handleShortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.altKey ||
        event.shiftKey ||
        !(event.ctrlKey || event.metaKey) ||
        event.code !== "KeyK"
      )
        return;
      // Leave keyboard ownership with a modal or another editable field.
      if (
        event.target instanceof Element &&
        event.target.closest(
          "input,textarea,select,[contenteditable=true],dialog[open],[role=dialog]",
        )
      )
        return;
      event.preventDefault();
      setOpen(true);
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [shortcut]);

  useEffect(() => {
    if (!open) {
      if (restoreFocus.current) {
        restoreFocus.current = false;
        trigger.current?.focus({ preventScroll: true });
      }
      return;
    }
    input.current?.focus({ preventScroll: true });
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function update(next: string) {
    if (valueProp === undefined) setInternal(next);
    onChange?.(next);
  }

  function closeAndFocus() {
    restoreFocus.current = true;
    setOpen(false);
  }

  async function submit() {
    if (ignoreSubmit.current || composing.current || pending.current) return;
    const next = value.trim();
    if (!next) return;
    pending.current = true;
    setPhase("pending");
    try {
      await onSearch?.(next);
      setLastQuery(next);
      update("");
      setPhase("idle");
      closeAndFocus();
    } catch {
      setPhase("error");
    } finally {
      pending.current = false;
    }
  }

  return (
    <form
      ref={root}
      role="search"
      aria-keyshortcuts={shortcut ? "Meta+K Control+K" : undefined}
      className={cn(
        "relative max-w-full rounded-xl border border-foreground/10 bg-card text-sm text-card-foreground shadow-sm focus-within:ring-1 focus-within:ring-foreground/35",
        open ? "w-[264px]" : "w-48",
        className,
      )}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          closeAndFocus();
        }
      }}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget)
        )
          setOpen(false);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="relative flex h-12 items-center overflow-hidden">
        <button
          ref={trigger}
          type="button"
          aria-expanded={open}
          inert={open}
          title={lastQuery ? label : undefined}
          tabIndex={open ? -1 : 0}
          className={
            "absolute inset-0 flex items-center gap-2.5 rounded-[inherit] px-3.5 text-left focus:outline-none! " +
            (open ? "pointer-events-none opacity-0" : "")
          }
          onClick={() => setOpen(true)}
        >
          <Search size={16} className="shrink-0" />
          <span className="min-w-0 flex-1 truncate">{lastQuery || label}</span>
          {shortcut ? (
            <kbd className="shrink-0 rounded-md border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
              {modifier} K
            </kbd>
          ) : null}
        </button>
        {open ? (
          <div className="relative flex w-full items-center gap-2 bg-card px-3 motion-safe:animate-in motion-safe:fade-in">
            <Search size={16} className="shrink-0" />
            <label id={labelId} htmlFor={fieldId} className="sr-only">
              {placeholder}
            </label>
            <input
              ref={input}
              id={fieldId}
              aria-labelledby={labelId}
              onCompositionStart={() => {
                composing.current = true;
              }}
              onCompositionEnd={() => {
                composing.current = false;
              }}
              onKeyDown={(event) => {
                const native = event.nativeEvent;
                if (
                  event.key === "Enter" &&
                  (composing.current ||
                    native.isComposing ||
                    native.keyCode === 229)
                ) {
                  ignoreSubmit.current = true;
                  event.preventDefault();
                  queueMicrotask(() => {
                    ignoreSubmit.current = false;
                  });
                  return;
                }
                if (event.key === "ArrowUp" && !value && lastQuery) {
                  event.preventDefault();
                  update(lastQuery);
                  setPhase("idle");
                }
              }}
              value={value}
              readOnly={phase === "pending"}
              placeholder={placeholder}
              className="min-w-0 flex-1 bg-transparent focus:outline-none!"
              onChange={(event) => {
                update(event.target.value);
                setPhase("idle");
              }}
            />
            <button
              type="submit"
              aria-label="Искать"
              disabled={!value.trim() || phase === "pending"}
              className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground disabled:opacity-40"
            >
              <ArrowRight size={15} />
              <span className="sr-only">Искать</span>
            </button>
          </div>
        ) : null}
      </div>
      {status ? (
        <p role="status" className="px-3.5 pb-2 text-xs text-destructive">
          {status}
        </p>
      ) : null}
    </form>
  );
}
