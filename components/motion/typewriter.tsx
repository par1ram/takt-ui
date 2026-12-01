// Ported from Kokonut UI (https://kokonutui.com/docs/texts/type-writer).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
const promptLabel = "Напечатать:";

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(reducedMotionQuery).matches
  );
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    const media = window.matchMedia(reducedMotionQuery);
    const sync = () => {
      setReduced((current) =>
        current === media.matches ? current : media.matches,
      );
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export function Typewriter({
  className,
  text = "Движение начинается.",
  interval = 45,
  onComplete,
}: {
  className?: string;
  text?: string;
  interval?: number;
  onComplete?: (text: string) => void;
}) {
  const reduced = usePrefersReducedMotion();
  const chars = Array.from(text);
  const [progress, setProgress] = useState({
    text,
    length: chars.length,
    run: 0,
  });
  if (progress.text !== text) {
    setProgress({ text, length: 0, run: progress.run + 1 });
  }
  const length = progress.text === text ? progress.length : 0;
  const run = progress.text === text ? progress.run : progress.run + 1;
  const shown = reduced ? chars.length : length;
  const onCompleteRef = useRef(onComplete);
  const doneRun = useRef(0);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const total = Array.from(text).length;
    if (reduced || length >= total) {
      if (run > 0 && doneRun.current !== run) {
        doneRun.current = run;
        onCompleteRef.current?.(text);
      }
      return;
    }
    const previous = Array.from(text)[length - 1] ?? "";
    const delay = Math.max(12, interval) * (/[.,!?…]/.test(previous) ? 3 : 1);
    const timer = setTimeout(() => {
      setProgress((current) =>
        current.text === text && current.run === run
          ? { ...current, length: Math.min(total, current.length + 1) }
          : current,
      );
    }, delay);
    return () => clearTimeout(timer);
  }, [reduced, length, text, interval, run]);

  const typed = chars.slice(0, shown).join("");
  return (
    <button
      type="button"
      className={cn(
        "w-56 rounded-xl border border-foreground/10 bg-card px-3 py-3 text-left font-mono text-sm font-medium text-card-foreground shadow-sm",
        className,
      )}
      onClick={() => {
        setProgress((current) => ({
          text,
          length: reduced ? Array.from(text).length : 0,
          run: current.run + 1,
        }));
      }}
    >
      {chars.length === 0 ? (
        <span role="status">{promptLabel}</span>
      ) : (
        <>
          <span className="sr-only">{promptLabel}</span>{" "}
          <span aria-hidden>
            <i className="mr-2 text-muted-foreground not-italic">›</i>
          </span>
          <span>{typed}</span>
          <i
            aria-hidden
            className="ml-0.5 inline-block h-[1em] w-px align-[-.1em] bg-current motion-safe:animate-pulse"
          />
        </>
      )}
    </button>
  );
}
