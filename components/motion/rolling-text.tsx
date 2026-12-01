"use client";
import { cn } from "@/lib/utils";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { RefreshCw } from "lucide-react";

const defaultWords = ["Добро пожаловать", "Bonjour", "Hello"];

function wrap(index: number, count: number) {
  if (count === 0) return 0;
  return ((index % count) + count) % count;
}

function clampIndex(index: number, count: number) {
  if (count <= 0) return 0;
  return Math.max(0, Math.min(count - 1, index));
}

export function RollingText({
  className,
  words = defaultWords,
  index,
  defaultIndex = 0,
  onIndexChange,
}: {
  className?: string;
  words?: readonly string[];
  /** Selected position. Omit it to let the component cycle the list itself. */
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
}) {
  const wordsKey = words.join("\0");
  const [seenWords, setSeenWords] = useState(wordsKey);
  const [internal, setInternal] = useState(() => wrap(defaultIndex, words.length));
  const [revision, setRevision] = useState(0);
  if (seenWords !== wordsKey) {
    setSeenWords(wordsKey);
    setRevision((current) => current + 1);
  }
  const reduced = useReducedMotion() === true;
  const count = words.length;
  const value = index ?? internal;
  const selected =
    count === 0
      ? 0
      : index === undefined
        ? clampIndex(value, count)
        : wrap(value, count);
  if (index === undefined && count > 0 && internal !== selected) {
    setInternal(selected);
  }
  const [seen, setSeen] = useState(selected);
  if (count > 0 && seen !== selected) {
    setSeen(selected);
    setRevision((current) => current + 1);
  }
  const word = words[selected] ?? "";
  function show(next: number) {
    if (count === 0) return;
    const normalized = wrap(next, count);
    if (index === undefined) setInternal(normalized);
    onIndexChange?.(normalized);
  }
  return (
    <button
      onKeyDown={(e) => {
        if (count === 0) return;
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        show(selected + (e.key === "ArrowRight" ? 1 : -1));
      }}
      type="button"
      aria-label={count === 0 ? undefined : word}
      onClick={() => show(selected + 1)}
      className={cn(
        "inline-flex cursor-pointer items-center gap-4 overflow-hidden rounded-md px-2 py-1 text-foreground",
        count === 0 ? "text-sm text-muted-foreground" : "",
        className,
      )}
    >
      {count === 0 ? (
        "Надписей нет"
      ) : (
        <span
          aria-hidden
          className="flex overflow-hidden font-serif text-[43px] leading-tight tracking-[-0.04em]"
        >
          {Array.from(word).map((letter, i) => (
            <motion.span
              key={revision + "-" + i}
              initial={revision !== 0 && !reduced ? { y: "100%" } : false}
              animate={{ y: 0 }}
              transition={{
                duration: reduced ? 0 : 0.46,
                delay: reduced ? 0 : Math.min(i, 10) * 0.029,
              }}
            >
              {letter}
            </motion.span>
          ))}
        </span>
      )}
      {count === 0 ? null : (
        <span className="grid size-8 place-items-center rounded-full bg-muted">
          <RefreshCw size={14} aria-hidden />
        </span>
      )}
    </button>
  );
}
