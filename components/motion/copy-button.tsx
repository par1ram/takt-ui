"use client";
import { cn } from "@/lib/utils";
import { action as surfaceAction } from "@/lib/takt-surface";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Copy, Check } from "lucide-react";

type Phase = "idle" | "copied" | "error";

function caption(
  phase: Phase,
  labels: { idle: string; copied: string; error: string },
) {
  switch (phase) {
    case "idle":
      return labels.idle;
    case "copied":
      return labels.copied;
    case "error":
      return labels.error;
    default: {
      const exhaustive: never = phase;
      return exhaustive;
    }
  }
}

export function CopyButton({
  className,
  text = "Takt Motion",
  label = "Скопировать",
  copiedLabel = "Скопировано",
  errorLabel = "Копирование недоступно",
  disabled = false,
  onCopy,
}: {
  className?: string;
  text?: string;
  label?: string;
  copiedLabel?: string;
  errorLabel?: string;
  disabled?: boolean;
  onCopy?: (text: string) => void | Promise<void>;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [pending, setPending] = useState(0);
  const [trackedText, setTrackedText] = useState(text);
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onCopyRef = useRef(onCopy);
  if (text !== trackedText) {
    setTrackedText(text);
    setPhase("idle");
  }
  useEffect(() => {
    onCopyRef.current = onCopy;
  }, [onCopy]);
  useLayoutEffect(() => {
    const current = generation;
    return () => {
      current.current += 1;
      clearTimeout(timer.current);
    };
  }, [text]);
  const message = caption(phase, {
    idle: label,
    copied: copiedLabel,
    error: errorLabel,
  });
  return (
    <button
      type="button"
      disabled={disabled}
      aria-busy={pending > 0}
      className={cn(surfaceAction, "min-w-36", className)}
      onClick={async () => {
        if (disabled) return;
        const id = ++generation.current;
        const snapshot = text;
        clearTimeout(timer.current);
        setPending((count) => count + 1);
        let next: Phase = "copied";
        try {
          await navigator.clipboard.writeText(snapshot);
          await onCopyRef.current?.(snapshot);
        } catch {
          next = "error";
        } finally {
          setPending((count) => Math.max(0, count - 1));
        }
        if (generation.current !== id) return;
        setPhase(next);
        timer.current = setTimeout(() => {
          if (generation.current === id) setPhase("idle");
        }, 2100);
      }}
    >
      {phase === "copied" ? (
        <Check
          aria-hidden
          className="motion-safe:animate-in motion-safe:zoom-in"
          size={16}
        />
      ) : (
        <Copy aria-hidden size={16} />
      )}
      <span
        key={phase}
        aria-live="polite"
        className="motion-safe:animate-in motion-safe:slide-in-from-bottom-1"
      >
        {message}
      </span>
    </button>
  );
}
