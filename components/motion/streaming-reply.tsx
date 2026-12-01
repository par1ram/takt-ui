"use client";
import { cn } from "@/lib/utils";
import {
  panel as surfacePanel,
  secondary as surfaceSecondary,
} from "@/lib/takt-surface";

import { useEffect, useState } from "react";

function prefersReducedMotion() {
  return (
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function replyAction(total: number, count: number, running: boolean) {
  if (total === 0 || (count === 0 && !running)) return "Показать ответ";
  if (running && count < total) return "Приостановить";
  if (count >= total) return "Повторить";
  return "Продолжить";
}

export function StreamingReply({
  className,
  text = "В основе интерфейса лежат ритм, контраст и движение.",
}: {
  className?: string;
  text?: string;
}) {
  const [source, setSource] = useState(text);
  const [revealed, setCount] = useState(0);
  const [running, setRunning] = useState(false);
  if (source !== text) {
    setSource(text);
    setCount(0);
    setRunning(false);
  }
  const words = text.trim() ? text.trim().split(/\s+/) : [];
  const count = Math.min(revealed, words.length);
  useEffect(() => {
    if (!running || count >= words.length) return;
    const id = setTimeout(() => setCount((current) => current + 1), 85);
    return () => clearTimeout(id);
  }, [running, count, words.length]);
  return (
    <div className={cn(surfacePanel + " grid w-56 gap-2", className)}>
      <p
        aria-live="polite"
        className="min-h-16 rounded-lg bg-muted px-3 py-2.5 text-sm leading-relaxed"
      >
        {count > 0
          ? words.slice(0, count).map((word, i) => (
              <span
                key={i}
                className="inline-block whitespace-pre motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
              >
                {word}{" "}
              </span>
            ))
          : "Предпросмотр ответа"}
        {running && count < words.length ? (
          <i
            aria-hidden
            className="inline-block size-1.5 rounded-full bg-primary motion-safe:animate-pulse"
          />
        ) : null}
      </p>
      <progress
        aria-label="Готовность ответа"
        max={Math.max(1, words.length)}
        value={count}
        className="h-1 w-full overflow-hidden rounded-full accent-primary"
      />
      <button
        type="button"
        className={surfaceSecondary}
        onClick={() => {
          if (!words.length) return;
          if (running && count < words.length) {
            setRunning(false);
            return;
          }
          if (prefersReducedMotion()) {
            setCount(words.length);
            setRunning(true);
            return;
          }
          if (count >= words.length) setCount(0);
          setRunning(true);
        }}
      >
        {replyAction(words.length, count, running)}
      </button>
    </div>
  );
}
