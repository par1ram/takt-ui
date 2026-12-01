"use client";
import { cn } from "@/lib/utils";

import { useEffect, useState } from "react";

const steps = 12;
const glyphs = "◒◇+≋⌁";

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ScrambleText({
  className,
  text = "SIGNAL",
}: {
  className?: string;
  text?: string;
}) {
  const [frame, setFrame] = useState(0);
  const [running, setRunning] = useState(false);
  const [seen, setSeen] = useState(text);
  if (seen !== text) {
    setSeen(text);
    setFrame(0);
    setRunning(false);
  }
  const revealed = frame >= steps;
  useEffect(() => {
    if (!running || frame >= steps) return;
    const timer = setTimeout(() => setFrame((current) => current + 1), 32);
    return () => clearTimeout(timer);
  }, [running, frame]);
  return (
    <button
      type="button"
      className={cn(
        "rounded-xl border border-foreground/10 bg-card px-4 py-2.5 font-mono text-3xl font-semibold tracking-[.085em] text-card-foreground shadow-sm",
        className,
      )}
      aria-label={text + " — расшифровать"}
      onClick={() => {
        if (revealed) return;
        if (reducedMotion()) {
          setFrame(steps);
          setRunning(false);
          return;
        }
        setRunning(true);
      }}
    >
      <span aria-hidden>
        {Array.from(text).map((letter, i, letters) => {
          const settled =
            i < Math.ceil((letters.length * frame) / steps) || /\s/.test(letter);
          return (
            <span key={i} className={settled ? "" : "text-primary"}>
              {settled ? letter : glyphs[(i + frame) % glyphs.length]}
            </span>
          );
        })}
      </span>
    </button>
  );
}
