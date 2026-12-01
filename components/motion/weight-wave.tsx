"use client";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

const wghtAxis = new Map<string, boolean>();

function fontHasWghtAxis(family: string) {
  const cached = wghtAxis.get(family);
  if (cached !== undefined) return cached;
  const light = document.createElement("span");
  const heavy = document.createElement("span");
  const shared =
    "position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;font-size:64px;font-weight:400;font-family:" +
    family +
    ";";
  light.style.cssText = shared + "font-variation-settings:'wght' 400";
  heavy.style.cssText = shared + "font-variation-settings:'wght' 900";
  light.textContent = "HHH";
  heavy.textContent = "HHH";
  document.body.append(light, heavy);
  const narrow = light.getBoundingClientRect().width;
  const wide = heavy.getBoundingClientRect().width;
  light.remove();
  heavy.remove();
  const supported = Math.abs(wide - narrow) > 0.5;
  wghtAxis.set(family, supported);
  return supported;
}

function letterStyle(
  active: number,
  index: number,
  variable: boolean,
): CSSProperties {
  const distance = active < 0 ? 0 : Math.abs(index - active);
  const lift = active < 0 ? 0 : Math.max(0, 4 - distance * 2);
  const translate = lift === 0 ? "none" : "0 " + -lift + "px";
  if (!variable) {
    return {
      opacity: active < 0 ? 1 : Math.max(0.45, 1 - distance * 0.18),
      textDecoration: active >= 0 && distance === 0 ? "underline" : "none",
      translate,
    };
  }
  return {
    fontWeight:
      active < 0
        ? 450
        : 350 + 550 * Math.exp(-Math.pow((index - active) / 1.65, 2)),
    translate,
  };
}

export function WeightWave({
  className,
  text = "Амплитуда",
}: {
  className?: string;
  text?: string;
}) {
  const root = useRef<HTMLButtonElement>(null);
  const [variable, setVariable] = useState(false);
  const [seen, setSeen] = useState(text);
  const [index, setIndex] = useState(-1);
  if (seen !== text) {
    setSeen(text);
    setIndex(-1);
  }
  const letters = Array.from(text);
  useLayoutEffect(() => {
    const family = root.current
      ? getComputedStyle(root.current).fontFamily
      : "sans-serif";
    setVariable(fontHasWghtAxis(family || "sans-serif"));
  }, [text]);
  if (!letters.length) {
    return (
      <button
        ref={root}
        type="button"
        className={cn("text-sm text-muted-foreground", className)}
      >
        Текста нет
      </button>
    );
  }
  return (
    <button
      ref={root}
      type="button"
      aria-label={text}
      className={cn(
        "cursor-pointer whitespace-pre-wrap text-4xl tracking-[-.055em]",
        className,
      )}
      onKeyDown={(event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        const step = event.key === "ArrowRight" ? 1 : -1;
        setIndex((current) => {
          const origin = current < 0 && event.key === "ArrowLeft" ? 0 : current;
          return (origin + step + letters.length) % letters.length;
        });
      }}
      onBlur={() => setIndex(-1)}
      onPointerLeave={() => setIndex(-1)}
      onClick={() =>
        setIndex((current) => (current + 1) % letters.length)
      }
    >
      {letters.map((letter, letterIndex) => (
        <span
          key={letterIndex}
          aria-hidden
          onPointerEnter={() => setIndex(letterIndex)}
          className="inline-block motion-safe:transition-[font-weight,opacity,translate] duration-350 ease-out motion-reduce:translate-none!"
          style={letterStyle(index, letterIndex, variable)}
        >
          {letter}
        </span>
      ))}
    </button>
  );
}
