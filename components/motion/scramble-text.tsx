"use client";
import { cn } from "@/lib/utils";

import { useEffect, useRef, useState } from "react";

const steps = 12;
const glyphs = "◒◇+≋⌁";

function reducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function ScrambleText({
  className,
  text = "SIGNAL",
  revealed,
  onReveal,
}: {
  className?: string;
  text?: string;
  revealed?: boolean;
  onReveal?: () => void;
}) {
  const onRevealRef = useRef(onReveal);
  useEffect(() => {
    onRevealRef.current = onReveal;
  }, [onReveal]);
  const [frame, setFrame] = useState(0);
  const [running, setRunning] = useState(false);
  const [seen, setSeen] = useState(text);
  if (seen !== text) {
    setSeen(text);
    setFrame(0);
    setRunning(false);
  }
  const shown = revealed === true ? steps : frame;
  const clear = shown >= steps;
  useEffect(() => {
    if (frame < steps) return;
    onRevealRef.current?.();
  }, [frame]);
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
        if (clear) return;
        if (revealed === false) {
          onReveal?.();
          return;
        }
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
            i < Math.ceil((letters.length * shown) / steps) || /\s/.test(letter);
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
