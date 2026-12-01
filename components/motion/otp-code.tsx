"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

function caretFrom(raw: string, cursor: number, limit: number) {
  const digitsBefore = raw.slice(0, Math.max(0, cursor)).replace(/\D/g, "").length;
  return Math.min(digitsBefore, limit);
}

export function OtpCode({
  className,
  length: requestedLength = 4,
  disabled = false,
  invalid = false,
  verified = false,
  error,
  value,
  onChange,
  onComplete,
}: {
  className?: string;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  verified?: boolean;
  error?: string;
  value?: string;
  onChange?: (code: string) => void;
  onComplete?: (code: string) => void;
}) {
  const length = Number.isFinite(requestedLength)
    ? Math.max(0, Math.floor(requestedLength))
    : 0;
  const [internal, setCode] = useState("");
  const [seenLength, setSeenLength] = useState(length);
  const [focused, setFocused] = useState(false);
  const [caret, setCaret] = useState(0);
  const lengthChanged = seenLength !== length;
  if (lengthChanged) {
    setSeenLength(length);
    setCode("");
    setCaret(0);
  }
  const raw = lengthChanged && value === undefined ? "" : (value ?? internal);
  const field = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const code = raw.replace(/\D/g, "").slice(0, length);
  const showError = invalid || Boolean(error);
  useLayoutEffect(() => {
    const node = field.current;
    if (!node || document.activeElement !== node || node.disabled) return;
    const point = Math.min(caret, node.value.length);
    if (node.selectionStart !== point || node.selectionEnd !== point) {
      node.setSelectionRange(point, point);
    }
  }, [caret, code]);
  const active = length > 0 ? Math.min(caret, length - 1) : 0;
  return (
    <label
      className={cn(
        "relative block rounded-lg focus-within:outline-2 focus-within:outline-offset-4",
        className,
      )}
    >
      <span className="mb-1 block text-xs font-medium text-muted-foreground">
        Одноразовый код
      </span>
      <span className="flex gap-1.5" aria-hidden>
        {Array.from({ length }, (_, i) => (
          <span
            key={i}
            data-cell
            data-caret={focused && i === active ? "true" : "false"}
            className={
              "grid h-12 w-10 place-items-center rounded-xl border bg-card font-mono text-2xl font-semibold text-card-foreground shadow-[inset_0_1px_2px_#0001,0_2px_3px_#0001] motion-safe:transition-[transform,border-color] " +
              (showError
                ? "border-destructive"
                : focused && i === active
                  ? "border-foreground ring-1 ring-foreground/25"
                  : verified
                    ? "border-emerald-600/60"
                    : "")
            }
          >
            <span
              key={code[i] ?? "empty"}
              className={
                code[i]
                  ? "motion-safe:animate-in motion-safe:slide-in-from-bottom-2 motion-safe:fade-in"
                  : "text-muted-foreground/50"
              }
            >
              {code[i] || "·"}
            </span>
          </span>
        ))}
      </span>
      <input
        ref={field}
        className="absolute inset-0 h-full w-full opacity-0"
        aria-label="Одноразовый код"
        aria-invalid={showError || undefined}
        aria-describedby={error ? errorId : undefined}
        disabled={disabled}
        inputMode="numeric"
        onSelect={(event) => {
          const node = event.currentTarget;
          setCaret(caretFrom(node.value, node.selectionStart ?? code.length, length));
        }}
        onFocus={(event) => {
          setFocused(true);
          const node = event.currentTarget;
          setCaret(caretFrom(node.value, node.selectionStart ?? code.length, length));
        }}
        onBlur={() => setFocused(false)}
        autoComplete="one-time-code"
        value={code}
        onChange={(event) => {
          if (disabled) return;
          const node = event.currentTarget;
          const entry = node.value;
          const next = entry.replace(/\D/g, "").slice(0, length);
          setCaret(caretFrom(entry, node.selectionStart ?? entry.length, next.length));
          if (value === undefined) setCode(next);
          onChange?.(next);
          if (length > 0 && next.length === length && next !== code) onComplete?.(next);
        }}
      />
      {error ? (
        <span id={errorId} role="alert" className="mt-1 block text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </label>
  );
}
