// Ported from Kokonut UI (https://kokonutui.com/docs/texts/dynamic-text).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { cn } from "@/lib/utils";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export function DynamicText({
  className,
  prefix = "Создавай",
  words = ["формы", "связи", "движение"],
  index: indexProp,
  onChange,
}: {
  className?: string;
  prefix?: string;
  words?: string[];
  index?: number;
  onChange?: (index: number) => void;
}) {
  const wordKey = words.join("\0");
  const [trackedWords, setTrackedWords] = useState(wordKey);
  const [requested, setRequested] = useState(0);
  if (wordKey !== trackedWords) {
    setTrackedWords(wordKey);
    setRequested(0);
  }
  const count = words.length;
  const selected = indexProp ?? requested;
  const index = count
    ? Math.min(
        count - 1,
        Math.max(0, Number.isFinite(selected) ? Math.trunc(selected) : 0),
      )
    : 0;
  const reduced = useReducedMotion();
  const classNameValue = cn(
    "grid justify-items-start gap-0.5 rounded-md text-left font-serif text-3xl leading-tight tracking-tight",
    className,
  );
  if (!count) {
    return (
      <button type="button" className={classNameValue}>
        <span className="text-sm font-sans text-muted-foreground">{prefix}</span>
        <span role="status" className="font-sans text-sm text-muted-foreground">
          Нет данных
        </span>
      </button>
    );
  }
  return (
    <button
      type="button"
      className={classNameValue}
      onClick={() => {
        const next = (index + 1) % count;
        if (indexProp === undefined) setRequested(next);
        onChange?.(next);
      }}
    >
      <span className="text-sm font-sans text-muted-foreground">{prefix}</span>
      <span className="inline-grid overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.strong
            exit={reduced ? { opacity: 0 } : { y: -16, opacity: 0, rotate: -3 }}
            key={index}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="col-start-1 row-start-1 inline-block pb-0.5"
          >
            {words[index]}
          </motion.strong>
        </AnimatePresence>
      </span>
    </button>
  );
}
