"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import {
  CornerDownLeft,
  PencilLine,
  Square,
  TextCursorInput,
} from "lucide-react";
import { cn } from "@/lib/utils";

type RequestState =
  | { kind: "ready" | "cancelled" | "failed" }
  | { kind: "pending" }
  | { kind: "sent"; message: string };

type PromptProps = {
  suggestions?: string[];
  value?: string;
  draftKey?: string;
  onChange?: (text: string) => void;
  onSend?: (text: string, signal: AbortSignal) => void | Promise<void>;
  className?: string;
};

export function PromptBox({
  suggestions = ["Найти идею", "Уточнить задачу"],
  draftKey,
  value,
  onChange,
  onSend,
  className,
}: PromptProps) {
  const hint = useId();
  const editor = useRef<HTMLTextAreaElement>(null);
  const [local, setLocal] = useState("");
  const content = value ?? local;
  const [state, setState] = useState<RequestState>({ kind: "ready" });
  const [version, setVersion] = useState({ content, draftKey });
  const current = useRef<AbortController | null>(null);
  const submitting = state.kind === "pending";

  if (version.content !== content || version.draftKey !== draftKey) {
    setVersion({ content, draftKey });
    if (version.draftKey !== draftKey) setLocal("");
    if (version.draftKey !== draftKey || content || state.kind !== "sent")
      setState({ kind: "ready" });
  }
  useLayoutEffect(
    () => () => {
      if (current.current) {
        current.current.abort();
        current.current = null;
        setState({ kind: "ready" });
      }
    },
    [content, draftKey],
  );

  function write(next: string) {
    if (value === undefined) setLocal(next);
    onChange?.(next);
  }
  function insert(next: string) {
    setState({ kind: "ready" });
    write(next);
    editor.current?.focus();
  }
  function stop() {
    current.current?.abort();
    current.current = null;
    setState({ kind: "cancelled" });
    editor.current?.focus();
  }
  async function submit() {
    const message = content.trim();
    if (current.current || !message) return;
    const request = new AbortController();
    current.current = request;
    setState({ kind: "pending" });
    try {
      await onSend?.(message, request.signal);
      if (request.signal.aborted) return;
      setState({ kind: "sent", message });
      write("");
    } catch {
      if (!request.signal.aborted) setState({ kind: "failed" });
    } finally {
      if (current.current === request) current.current = null;
    }
  }

  return (
    <form
      className={cn(
        "flex w-80 max-w-full flex-col gap-3 rounded-xl border bg-card p-3 text-left text-card-foreground shadow-sm",
        className,
      )}
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label className="grid min-w-0 gap-2 text-xs font-medium">
        <span className="flex items-center gap-2">
          <TextCursorInput size={16} aria-hidden />
          Запрос
        </span>
        <textarea
          ref={editor}
          value={content}
          aria-describedby={hint}
          aria-invalid={state.kind === "failed" || undefined}
          readOnly={submitting}
          placeholder="О чём спросить?"
          rows={3}
          className="w-full min-w-0 resize-y rounded-lg border bg-background p-2 text-sm font-normal focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(event) => write(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (
              event.nativeEvent.isComposing ||
              event.nativeEvent.keyCode === 229
            )
              return;
            if (event.key === "Escape" && submitting) {
              event.stopPropagation();
              stop();
            }
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              if (!event.repeat) void submit();
            }
          }}
        />
      </label>
      {state.kind === "sent" ? (
        <button
          type="button"
          className="flex min-w-0 items-center gap-2 rounded-md bg-muted p-2 text-xs"
          onClick={() => insert(state.message)}
          aria-label="Редактировать прошлый запрос"
        >
          <PencilLine size={14} className="shrink-0" />
          <span className="truncate">{state.message}</span>
        </button>
      ) : (
        !content &&
        suggestions.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {suggestions.map((idea) => (
              <button
                type="button"
                key={idea}
                onClick={() => insert(idea)}
                className="max-w-full rounded-full bg-secondary px-2 py-1 text-left text-xs wrap-anywhere hover:underline"
              >
                {idea}
              </button>
            ))}
          </div>
        )
      )}
      <div className="flex items-center justify-between gap-2">
        <span
          id={hint}
          role={state.kind === "failed" ? "alert" : "status"}
          className={cn(
            "text-xs text-muted-foreground",
            state.kind === "failed" && "text-destructive",
          )}
        >
          {state.kind === "failed"
            ? "Не удалось отправить"
            : state.kind === "cancelled"
              ? "Отмена"
              : submitting
                ? "Отправка…"
                : state.kind === "sent"
                  ? "Отправлено"
                  : "Shift + Enter · новая строка"}
        </span>
        <button
          key={submitting ? "cancel" : "send"}
          type={submitting ? "button" : "submit"}
          onClick={submitting ? stop : undefined}
          disabled={!content.trim()}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-primary px-2 text-xs text-primary-foreground disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Square size={13} />
              Отмена
            </>
          ) : (
            <>
              <CornerDownLeft size={14} />
              Отправить
            </>
          )}
        </button>
      </div>
    </form>
  );
}
