"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export function GooMorph({
  className,
  words = ["Жидкость", "Форма", "Контур"],
  index: indexProp,
  onIndexChange,
}: {
  className?: string;
  words?: string[];
  index?: number;
  onIndexChange?: (index: number) => void;
}) {
  const wordsKey = words.join("\0");
  const [seen, setSeen] = useState(wordsKey);
  const [requested, setRequested] = useState(0);
  if (seen !== wordsKey) {
    setSeen(wordsKey);
    setRequested(0);
  }
  const reduced = useReducedMotion() === true;
  const total = words.length;
  const cursor = indexProp ?? requested;
  const index = total === 0 ? 0 : ((cursor % total) + total) % total;
  const word = words[index] ?? "";
  if (total === 0) {
    return (
      <span className={cn("text-sm text-muted-foreground", className)} role="status">
        Надписей нет
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-label={"Сменить надпись: " + word}
      className={cn(
        "inline-grid place-items-center overflow-hidden rounded-lg px-3 py-2 text-[40px] leading-tight font-black tracking-[-.07em]",
        className,
      )}
      onClick={() => {
        const next = (index + 1) % total;
        if (indexProp === undefined) setRequested(next);
        onIndexChange?.(next);
      }}
    >
      <AnimatePresence initial={false}>
        <motion.span
          exit={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, filter: "blur(2.5px)", scaleX: 1.06 }
          }
          key={index}
          aria-hidden
          className="col-start-1 row-start-1 inline-block"
          initial={
            reduced
              ? false
              : { filter: "blur(2px)", scaleX: 0.83, scaleY: 1.13 }
          }
          animate={{ filter: "blur(0px)", scaleX: 1, scaleY: 1 }}
          transition={{
            duration: reduced ? 0 : 0.4,
            ease: [0.18, 0.85, 0.25, 1],
          }}
        >
          {word}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only" aria-live="polite">
        {word}
      </span>
    </button>
  );
}
