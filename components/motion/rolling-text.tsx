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
  const [internal, setInternal] = useState(defaultIndex);
  const reduced = useReducedMotion();
  const count = words.length;
  const selected = count === 0 ? 0 : wrap(index ?? internal, count);
  const [revision, setRevision] = useState(0);
  const [seen, setSeen] = useState(selected);
  if (seen !== selected) {
    setSeen(selected);
    setRevision((current) => current + 1);
  }
  if (count === 0) return null;
  const word = words[selected] ?? "";
  function show(next: number) {
    const normalized = wrap(next, count);
    if (index === undefined) setInternal(normalized);
    onIndexChange?.(normalized);
  }
  return (
    <button
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        show(selected + (e.key === "ArrowRight" ? 1 : -1));
      }}
      type="button"
      aria-label={word + " — сменить слово"}
      onClick={() => show(selected + 1)}
      className={cn(
        "inline-flex cursor-pointer items-center gap-4 overflow-hidden rounded-md px-2 py-1 text-foreground",
        className,
      )}
    >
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
      <span className="grid size-8 place-items-center rounded-full bg-muted">
        <RefreshCw size={14} aria-hidden />
      </span>
    </button>
  );
}
