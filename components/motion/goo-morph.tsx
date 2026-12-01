"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export function GooMorph({
  className,
  words = ["Жидкость", "Форма", "Контур"],
}: {
  className?: string;
  words?: string[];
}) {
  const [requested, setRequested] = useState(0);
  const reduced = useReducedMotion() === true;
  const total = words.length;
  const index = total === 0 ? 0 : ((requested % total) + total) % total;
  const word = words[index] ?? "";
  if (total === 0) return null;
  return (
    <button
      type="button"
      aria-label={"Сменить надпись: " + word}
      className={cn(
        "inline-grid place-items-center overflow-hidden rounded-lg px-3 py-2 text-[40px] leading-tight font-black tracking-[-.07em]",
        className,
      )}
      onClick={() =>
        setRequested((current) => {
          if (total === 0) return 0;
          const safe = ((current % total) + total) % total;
          return (safe + 1) % total;
        })
      }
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
