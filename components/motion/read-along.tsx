"use client";
import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { Pause, Play, SkipForward } from "lucide-react";
import { panel } from "@/lib/takt-surface";
export function ReadAlong({
  className,
  text = "Всё начинается с простого движения.",
  interval = 600,
  index: indexProp,
  onIndexChange,
}: {
  className?: string;
  text?: string;
  interval?: number;
  index?: number;
  onIndexChange?: (index: number) => void;
}) {
  const highlight = useId();
  const reduced = useReducedMotion();
  const onIndexChangeRef = useRef(onIndexChange);
  useEffect(() => {
    onIndexChangeRef.current = onIndexChange;
  }, [onIndexChange]);
  const words = text.trim() ? text.trim().split(/\s+/) : [];
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [source, setSource] = useState(text);
  if (source !== text) {
    setSource(text);
    setIndex(0);
    setPlaying(false);
  }
  const last = words.length - 1;
  const cursor = indexProp ?? index;
  const position = words.length === 0 ? -1 : Math.min(Math.max(0, cursor), last);
  function move(next: number) {
    if (indexProp === undefined) setIndex(next);
    onIndexChange?.(next);
  }
  useEffect(() => {
    if (!playing || position < 0) return;
    const id = setTimeout(
      () => {
        if (position >= last) setPlaying(false);
        else {
          const next = position + 1;
          if (indexProp === undefined) setIndex(next);
          onIndexChangeRef.current?.(next);
        }
      },
      Math.max(120, interval),
    );
    return () => clearTimeout(id);
  }, [playing, position, last, interval, indexProp]);
  const control =
    "grid size-8 place-items-center rounded-full hover:bg-muted motion-safe:active:scale-95";
  return (
    <section className={cn(panel + " w-60 max-w-full", className)}>
      <div
        aria-label={text}
        className="mb-3 flex max-h-28 flex-wrap gap-x-1 gap-y-0.5 overflow-auto text-lg leading-relaxed font-medium tracking-tight"
      >
        {words.length === 0 ? (
          <p role="status">Текста нет</p>
        ) : null}
        {words.map((word, i) => {
          const current = i === position;
          const read = i < position;
          return (
            <button
              type="button"
              aria-current={current ? "true" : undefined}
              aria-label={"Читать со слова «" + word + "»"}
              onClick={() => move(i)}
              key={word + ":" + i}
              className={
                "relative isolate rounded px-0.5 motion-safe:transition-colors motion-safe:duration-300 " +
                (current
                  ? "font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-4"
                  : read
                    ? "text-foreground/45"
                    : "text-muted-foreground")
              }
            >
              {current ? (
                <motion.span
                  aria-hidden
                  layoutId={highlight}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 230, damping: 31 }
                  }
                  className="absolute inset-0 -z-10 rounded bg-primary/15"
                />
              ) : null}
              {word}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1 border-t pt-2">
        <button
          type="button"
          className={control}
          disabled={words.length === 0}
          aria-label={playing ? "Приостановить чтение" : "Воспроизвести чтение"}
          onClick={() => {
            if (!playing && position === last) move(0);
            setPlaying((now) => !now);
          }}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <button
          type="button"
          className={control}
          disabled={words.length === 0}
          aria-label="Выделить следующее слово"
          onClick={() => {
            setPlaying(false);
            move(position === last ? 0 : position + 1);
          }}
        >
          <SkipForward size={15} />
        </button>
        <output className="ml-auto font-mono text-xs tabular-nums">
          {Math.max(0, position + 1)} / {words.length}
        </output>
      </div>
    </section>
  );
}
