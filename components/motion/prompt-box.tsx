"use client";
import { cn } from "@/lib/utils";
import { useId, useRef, useState } from "react";
import { ArrowUp, Check, LoaderCircle, Undo2 } from "lucide-react";
import { panel } from "@/lib/takt-surface";

const defaultSuggestions = ["Найти идею", "Уточнить задачу"];

type PromptStatus = "idle" | "error" | "cancelled";

function promptNotice(status: PromptStatus): {
  role: "alert" | "status";
  text: string;
} {
  switch (status) {
    case "error":
      return { role: "alert", text: "Не удалось отправить" };
    case "cancelled":
      return { role: "status", text: "Отмена" };
    case "idle":
      return { role: "status", text: "Shift + Enter · новая строка" };
    default: {
      const unreachable: never = status;
      return unreachable;
    }
  }
}

export function PromptBox({
  className,
  onSend,
  onChange,
  suggestions = defaultSuggestions,
  value,
}: {
  className?: string;
  suggestions?: string[];
  value?: string;
  onChange?: (text: string) => void;
  onSend?: (text: string, signal: AbortSignal) => void | Promise<void>;
}) {
  const [draft, setDraft] = useState("");
  const [last, setLast] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<PromptStatus>("idle");
  const fieldId = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const pending = useRef(false);
  const flight = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const text = value ?? draft;
  function update(next: string) {
    if (value === undefined) setDraft(next);
    onChange?.(next);
  }
  function cancel() {
    flight.current += 1;
    abort.current?.abort();
    abort.current = null;
    pending.current = false;
    setBusy(false);
    setStatus("cancelled");
    field.current?.focus();
  }
  async function send() {
    const message = text.trim();
    if (!message || pending.current) return;
    const controller = new AbortController();
    const id = flight.current + 1;
    flight.current = id;
    abort.current = controller;
    pending.current = true;
    setBusy(true);
    setStatus("idle");
    try {
      await onSend?.(message, controller.signal);
      if (flight.current !== id || controller.signal.aborted) return;
      setLast(message);
      update("");
    } catch {
      if (flight.current !== id || controller.signal.aborted) return;
      setStatus("error");
    } finally {
      if (flight.current === id) {
        pending.current = false;
        setBusy(false);
        abort.current = null;
      }
    }
  }
  const notice = promptNotice(status);
  return (
    <form
      className={cn(panel + " grid w-72 max-w-full gap-2", className)}
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      {last.length > 0 ? (
        <div className="flex items-center gap-1.5 rounded-lg bg-muted px-2 py-1.5 text-xs motion-safe:animate-in motion-safe:slide-in-from-bottom-1">
          <Check size={13} />
          <output className="min-w-0 flex-1 truncate">{last}</output>
          <button
            type="button"
            aria-label="Редактировать прошлый запрос"
            disabled={busy}
            onClick={() => {
              update(last);
              setLast("");
              field.current?.focus();
            }}
          >
            <Undo2 size={14} />
          </button>
        </div>
      ) : null}
      {text.length === 0 && last.length === 0 && suggestions.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {suggestions.map((suggestion) => (
            <button
              type="button"
              className="rounded-md border bg-muted px-2.5 py-1.5 text-[11px] hover:bg-background"
              key={suggestion}
              onClick={() => {
                update(suggestion);
                field.current?.focus();
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}
      <label htmlFor={fieldId} className="text-xs font-medium">
        Запрос
      </label>
      <textarea
        ref={field}
        id={fieldId}
        rows={2}
        readOnly={busy}
        placeholder="О чём спросить?"
        value={text}
        onChange={(e) => {
          update(e.target.value);
          setStatus("idle");
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            void send();
          }
        }}
        className="min-w-0 resize-none rounded-md bg-transparent px-1 text-sm leading-relaxed outline-offset-2"
      />
      <div className="flex items-center justify-between border-t pt-2">
        <small
          role={notice.role}
          className={
            "text-[10px] " +
            (status === "error" ? "text-destructive" : "text-muted-foreground")
          }
        >
          {notice.text}
        </small>
        {busy ? (
          <button
            type="button"
            aria-label="Отмена"
            onClick={cancel}
            className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground"
          >
            <span className="motion-safe:animate-spin">
              <LoaderCircle size={15} />
            </span>
          </button>
        ) : (
          <button
            type="submit"
            aria-label="Отправить"
            disabled={text.trim().length === 0}
            className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground motion-safe:transition-transform motion-safe:active:scale-90 disabled:opacity-35"
          >
            <ArrowUp size={16} />
          </button>
        )}
      </div>
    </form>
  );
}
