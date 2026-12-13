"use client";

import { cn } from "@/lib/utils";

import { ArrowUp, Check } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type ComposerStatus = "idle" | "sending" | "sent" | "error";

function statusText(status: ComposerStatus, busy: boolean) {
  switch (status) {
    case "sent":
      return "Отправлено";
    case "error":
      return "Ошибка отправки. Попробуйте ещё раз.";
    case "sending":
      return "Отправка…";
    case "idle":
      return busy ? "Отправка…" : "Shift + Enter · новая строка";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

export function ChatComposer({
  value: valueProp,
  onChange,
  onSend,
  placeholder = "Написать сообщение",
  pending = false,
  disabled = false,
  draftKey,
  className,
}: {
  className?: string;
  pending?: boolean;
  disabled?: boolean;
  draftKey?: string;
  value?: string;
  onChange?: (text: string) => void;
  onSend?: (text: string) => void | Promise<void>;
  placeholder?: string;
}) {
  const [internal, setInternal] = useState("");
  const [status, setStatus] = useState<ComposerStatus>("idle");
  const sending = useRef<symbol | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const errorId = useId();
  const fieldId = useId();
  const labelId = useId();
  const value = valueProp ?? internal;
  const busy = pending || status === "sending";
  // An external edit or a new conversation supersedes the pending submission.
  const [revision, setRevision] = useState({ value, draftKey });
  if (revision.value !== value || revision.draftKey !== draftKey) {
    setRevision({ value, draftKey });
    if (revision.draftKey !== draftKey) setInternal("");
    if (status !== "sent" || value || revision.draftKey !== draftKey)
      setStatus("idle");
  }
  useLayoutEffect(
    () => () => {
      if (sending.current) {
        sending.current = null;
        setStatus("idle");
      }
    },
    [value, draftKey],
  );
  function update(next: string) {
    if (valueProp === undefined) setInternal(next);
    onChange?.(next);
  }
  async function submit() {
    if (disabled || !value.trim() || busy || sending.current) return;
    const submission = Symbol();
    sending.current = submission;
    setStatus("sending");
    try {
      await onSend?.(value.trim());
      if (sending.current !== submission) return;
      update("");
      setStatus("sent");
    } catch {
      if (sending.current === submission) setStatus("error");
    } finally {
      if (sending.current === submission) sending.current = null;
    }
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
      className={cn(
        "w-full min-w-0 rounded-xl border bg-background p-2.5 text-left shadow-xs has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-ring/55 forced-colors:has-[textarea:focus-visible]:outline-2",
        status === "error" ? "border-destructive" : undefined,
        className,
      )}
    >
      <label id={labelId} htmlFor={fieldId} className="sr-only">
        {placeholder}
      </label>
      <textarea
        ref={input}
        id={fieldId}
        rows={2}
        aria-labelledby={labelId}
        aria-invalid={status === "error" ? true : undefined}
        aria-errormessage={status === "error" ? errorId : undefined}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        readOnly={busy}
        onChange={(event) => {
          update(event.target.value);
          setStatus("idle");
        }}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing &&
            event.nativeEvent.keyCode !== 229
          ) {
            event.preventDefault();
            if (!event.repeat) void submit();
          }
        }}
        className="block w-full resize-none bg-transparent px-1 py-0.5 text-sm text-foreground outline-none focus-visible:outline-none! placeholder:text-muted-foreground"
      />
      <div className="flex items-end justify-between gap-2">
        <span
          id={errorId}
          role="status"
          className="flex items-center gap-1 px-1 text-xs text-muted-foreground"
        >
          {status === "sent" ? <Check size={13} /> : null}
          {statusText(status, busy)}
        </span>
        <Button
          type="submit"
          size="icon"
          aria-label="Отправить сообщение"
          disabled={disabled || !value.trim() || busy}
          className="rounded-full motion-safe:active:scale-90"
          onClick={() => input.current?.focus({ preventScroll: true })}
        >
          <ArrowUp />
          <span className="sr-only">Отправить сообщение</span>
        </Button>
      </div>
    </form>
  );
}
