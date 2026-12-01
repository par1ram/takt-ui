"use client";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel } from "@/lib/takt-surface";

const defaultLabel = "Громкость";

function clamp(level: number) {
  if (!Number.isFinite(level)) return 0;
  return Math.min(100, Math.max(0, level));
}

function readable(text: string, fallback: string) {
  return text.trim() ? text : fallback;
}

export function WaveSlider({
  className,
  label = defaultLabel,
  defaultValue = 60,
  value: valueProp,
  onValueChange,
}: {
  className?: string;
  label?: string;
  defaultValue?: number;
  value?: number;
  onValueChange?: (value: number) => void;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const value = clamp(valueProp ?? internal);
  const remembered = useRef(value > 0 ? value : 60);
  const labelId = useId();
  const valueId = useId();
  const caption = readable(label, defaultLabel);
  useLayoutEffect(() => {
    if (value > 0) remembered.current = value;
  }, [value]);
  function setVolume(next: number) {
    const clamped = clamp(next);
    if (clamped > 0) remembered.current = clamped;
    else if (value > 0) remembered.current = value;
    if (valueProp === undefined) setInternal(clamped);
    onValueChange?.(clamped);
  }
  const muteLabel = value === 0 ? "Включить звук" : "Выключить звук";
  return (
    <div
      className={cn(
        panel +
          " flex w-60 max-w-full items-center gap-2.5 rounded-full! px-2.5! py-1!",
        className,
      )}
    >
      <span id={labelId} className="sr-only">
        {caption}
      </span>
      <span className="flex shrink-0 items-center text-xs font-medium">
        <button
          type="button"
          aria-pressed={value === 0}
          className="grid size-9 place-items-center rounded-full bg-muted"
          onClick={() => {
            if (value > 0) setVolume(0);
            else setVolume(remembered.current > 0 ? remembered.current : 60);
          }}
        >
          {value === 0 ? (
            <VolumeX aria-hidden size={15} />
          ) : (
            <Volume2 aria-hidden size={15} />
          )}
          <span className="sr-only">{muteLabel}</span>
        </button>
      </span>
      <span className="relative flex h-11 min-w-0 flex-1 items-center rounded focus-within:ring-1 focus-within:ring-foreground/35">
        <span
          aria-hidden
          className="relative mx-1 h-1 w-full rounded-full bg-foreground/15"
        >
          <i
            className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-primary motion-safe:transition-transform motion-safe:duration-150"
            style={{ transform: "scaleX(" + value / 100 + ")" }}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-1/2 motion-safe:transition-transform motion-safe:duration-150"
            style={{ transform: "translateX(" + value + "%)" }}
          >
            <i className="absolute left-0 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary" />
          </span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          aria-labelledby={labelId}
          aria-describedby={valueId}
          aria-valuetext={value + "%"}
          value={value}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          onChange={(event) => setVolume(event.currentTarget.valueAsNumber)}
        />
      </span>
      <output id={valueId} className="w-9 text-right font-mono text-xs tabular-nums">
        {value}%
      </output>
    </div>
  );
}
