"use client";

import { cn } from "@/lib/utils";

import { ArrowUp, Check } from "lucide-react";
import { useId, useRef, useState } from "react";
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
  className,
}: {
  className?: string;
  pending?: boolean;
  value?: string;
  onChange?: (text: string) => void;
  onSend?: (text: string) => void | Promise<void>;
  placeholder?: string;
}) {
  const [internal, setInternal] = useState("");
  const [status, setStatus] = useState<ComposerStatus>("idle");
  const sending = useRef(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const errorId = useId();
  const fieldId = useId();
  const labelId = useId();
  const value = valueProp ?? internal;
  const busy = pending || status === "sending";
  function update(next: string) {
    if (valueProp === undefined) setInternal(next);
    onChange?.(next);
  }
  async function submit() {
    if (!value.trim() || busy || sending.current) return;
    sending.current = true;
    setStatus("sending");
    try {
      await onSend?.(value.trim());
      update("");
      setStatus("sent");
    } catch {
      setStatus("error");
    } finally {
      sending.current = false;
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
          className="flex items-center gap-1 px-1 text-[11px] text-muted-foreground"
        >
          {status === "sent" ? <Check size={13} /> : null}
          {statusText(status, busy)}
        </span>
        <Button
          type="submit"
          size="icon"
          aria-label="Отправить сообщение"
          disabled={!value.trim() || busy}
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
