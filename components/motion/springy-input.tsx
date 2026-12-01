"use client";
import { cn } from "@/lib/utils";
import { useId, useRef, useState } from "react";
import { ArrowRight, Check, Search, X } from "lucide-react";
import { panel } from "@/lib/takt-surface";

type Phase = "idle" | "pending" | "done" | "error";

function phaseMessage(phase: Phase) {
  switch (phase) {
    case "idle":
      return "";
    case "pending":
      return "Ищем";
    case "done":
      return "Запрос принят";
    case "error":
      return "Не удалось выполнить запрос";
    default: {
      const exhaustive: never = phase;
      return exhaustive;
    }
  }
}

export function SpringyInput({
  className,
  label = "Поиск",
  placeholder = "Поиск по проекту",
  value,
  defaultValue = "",
  onChange,
  onSubmit,
}: {
  className?: string;
  label?: string;
  placeholder?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (text: string) => void;
  onSubmit?: (query: string) => void | Promise<void>;
}) {
  const fieldId = useId();
  const [internal, setInternal] = useState(defaultValue);
  const [phase, setPhase] = useState<Phase>("idle");
  const text = value ?? internal;
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef(false);

  function update(next: string) {
    if (value === undefined) setInternal(next);
    setPhase("idle");
    onChange?.(next);
  }

  async function submit() {
    const query = text.trim();
    if (!query || pending.current) return;
    pending.current = true;
    setPhase("pending");
    try {
      await onSubmit?.(query);
      setPhase("done");
    } catch {
      setPhase("error");
    } finally {
      pending.current = false;
    }
  }

  const message = phaseMessage(phase);
  const waiting = phase === "pending";
  return (
    <form
      className={cn(
        panel +
          " flex w-64 flex-wrap items-center gap-2 px-3 py-2 motion-safe:transition-colors has-[input:focus]:border-foreground/55 forced-colors:has-[input:focus]:outline-2 forced-colors:has-[input:focus]:outline-[Highlight]",
        className,
      )}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label htmlFor={fieldId} className="w-full text-xs font-medium">
        {label}
      </label>
      <span className="shrink-0 text-muted-foreground motion-safe:animate-in motion-safe:zoom-in-90">
        <Search size={17} />
      </span>
      <input
        ref={input}
        id={fieldId}
        type="search"
        className="h-8 min-w-0 flex-1 bg-transparent text-sm focus:outline-none! [&::-webkit-search-cancel-button]:hidden"
        placeholder={placeholder}
        value={text}
        readOnly={waiting}
        onChange={(event) => update(event.target.value)}
      />
      {text ? (
        <button
          type="button"
          aria-label="Очистить"
          disabled={waiting}
          className="rounded-md p-1 text-muted-foreground disabled:opacity-30"
          onClick={() => {
            update("");
            input.current?.focus();
          }}
        >
          <X size={13} />
        </button>
      ) : null}
      <button
        type="submit"
        disabled={waiting || !text.trim()}
        aria-label="Найти"
        className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground disabled:opacity-30"
      >
        {phase === "done" ? (
          <Check
            size={14}
            className="motion-safe:animate-in motion-safe:zoom-in-75"
          />
        ) : (
          <ArrowRight size={14} />
        )}
      </button>
      {phase === "error" ? (
        <span role="alert" className="basis-full text-xs text-destructive">
          {message}
        </span>
      ) : (
        <span className="sr-only" role="status">
          {message}
        </span>
      )}
    </form>
  );
}
