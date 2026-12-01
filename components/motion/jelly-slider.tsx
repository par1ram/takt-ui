"use client";

import { useRef, useState } from "react";
import { motion, useMotionValue, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

function clampLevel(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function JellySlider({
  className,
  label = "Упругость",
  defaultValue = 45,
  value,
  onValueChange,
  onChange,
}: {
  className?: string;
  label?: string;
  defaultValue?: number;
  value?: number;
  onValueChange?: (value: number) => void;
  onChange?: (value: number) => void;
}) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const [drag, setDrag] = useState(false);
  const reduced = useReducedMotion() === true;
  const level = clampLevel(value ?? uncontrolled);
  const pointer = useRef({ active: false, left: 0, width: 1, x: 0 });
  const scaleX = useMotionValue(1);
  const scaleY = useMotionValue(1);
  function commit(next: number) {
    const clamped = clampLevel(next);
    if (value === undefined) setUncontrolled(clamped);
    onValueChange?.(clamped);
    onChange?.(clamped);
  }
  function follow(clientX: number) {
    pointer.current.x = clientX;
    if (!pointer.current.active || reduced) return;
    const delta =
      (clientX - pointer.current.left) / pointer.current.width - level / 100;
    const squash = Math.max(-0.18, Math.min(0.18, delta));
    scaleX.set(1.22 + squash);
    scaleY.set(0.8 - squash * 0.5);
  }
  function release() {
    pointer.current.active = false;
    scaleX.set(1);
    scaleY.set(1);
    setDrag(false);
  }
  return (
    <label className={cn(surfacePanel + " grid w-52 gap-3", className)}>
      <span className="flex justify-between">
        {label}
        <output>{level}%</output>
      </span>
      <span className="relative mx-2 h-5 rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4">
        <span className="absolute inset-x-0 top-2 h-1 rounded bg-muted-foreground/40" />
        <span
          aria-hidden
          className="absolute inset-x-0 top-2 h-1 origin-left rounded bg-primary"
          style={{ transform: "scaleX(" + level / 100 + ")" }}
        />
        {drag ? (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-7"
            style={{ transform: "translateX(" + level + "%)" }}
          >
            <span className="absolute left-0 -translate-x-1/2 rounded-md bg-primary px-1.5 py-1 font-mono text-[10px] text-primary-foreground motion-safe:animate-in motion-safe:slide-in-from-bottom-1">
              {level}
            </span>
          </span>
        ) : null}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0"
          style={{ transform: "translateX(" + level + "%)" }}
        >
          <motion.span
            style={{ x: "-50%", scaleX, scaleY }}
            className="absolute left-0 top-0 size-5 rounded-full bg-primary"
          />
        </span>
        <input
          type="range"
          min={0}
          max={100}
          className="absolute inset-0 w-full opacity-0"
          aria-label={label}
          aria-valuetext={level + "%"}
          value={level}
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return;
            const rect = event.currentTarget.getBoundingClientRect();
            pointer.current.left = rect.left;
            pointer.current.width = rect.width || 1;
            pointer.current.active = true;
            pointer.current.x = event.clientX;
            event.currentTarget.setPointerCapture(event.pointerId);
            if (!reduced) {
              scaleX.set(1.22);
              scaleY.set(0.8);
            }
            setDrag(true);
          }}
          onPointerMove={(event) => {
            if (!pointer.current.active) return;
            follow(event.clientX);
          }}
          onLostPointerCapture={release}
          onPointerUp={release}
          onPointerCancel={release}
          onBlur={release}
          onChange={(event) => commit(Number(event.target.value))}
        />
      </span>
    </label>
  );
}
