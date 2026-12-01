// Ported from Kokonut UI (https://kokonutui.com/docs/inputs/detent-dial).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { cn } from "@/lib/utils";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

const MIN = 0;
const MAX = 10;
const RESET = 4;
const STEP = 27;
const CENTER = 12;
// A single sample larger than this is a jump across the hub, not a turn along the rim.
const MAX_STEP = 90;

function clamp(value: number) {
  return Math.min(MAX, Math.max(MIN, value));
}

function snap(value: number) {
  if (!Number.isFinite(value)) return MIN;
  return clamp(Math.round(value));
}

function rotation(notch: number) {
  return -135 + notch * STEP;
}

function pointerAngle(event: ReactPointerEvent<HTMLInputElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  const x = event.clientX - box.left - box.width / 2;
  const y = event.clientY - box.top - box.height / 2;
  if (Math.hypot(x, y) < CENTER) return null;
  return (Math.atan2(x, -y) * 180) / Math.PI;
}

export function DetentDial({
  className,
  label = "Уровень",
  value,
  defaultValue = RESET,
  disabled = false,
  onChange,
}: {
  className?: string;
  label?: string;
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  onChange?: (value: number) => void;
}) {
  const [uncontrolled, setUncontrolled] = useState(() => snap(defaultValue));
  const level = snap(value ?? uncontrolled);
  const valueId = useId();
  const labelId = useId();
  const announced = useRef(level);
  const arrow = useRef<HTMLSpanElement>(null);
  const grip = useRef<{ id: number; angle: number; notch: number } | null>(
    null,
  );

  useEffect(() => {
    if (value !== undefined) announced.current = level;
  }, [value, level]);

  function paint(notch: number, dragging: boolean) {
    const node = arrow.current;
    if (!node) return;
    node.style.transitionProperty = dragging ? "none" : "";
    node.style.transform = "rotate(" + rotation(notch) + "deg)";
  }

  useLayoutEffect(() => {
    const drag = grip.current;
    if (drag) paint(drag.notch, true);
    else paint(level, false);
  }, [level]);

  function commit(next: number) {
    const rounded = snap(next);
    if (rounded === announced.current) return;
    announced.current = rounded;
    if (value === undefined) setUncontrolled(rounded);
    onChange?.(rounded);
  }

  function release() {
    const drag = grip.current;
    if (!drag) return;
    grip.current = null;
    commit(drag.notch);
    paint(value === undefined ? snap(drag.notch) : level, false);
  }

  return (
    <label
      className={cn(
        "group relative grid w-36 justify-items-center gap-1 rounded-xl",
        className,
      )}
    >
      <span className="relative grid size-[116px] place-items-center rounded-full group-focus-within:ring-1">
        {Array.from({ length: 31 }, (_, index) => (
          <i
            key={index}
            aria-hidden
            className="pointer-events-none absolute inset-1"
            style={{ transform: "rotate(" + (-135 + index * 9) + "deg)" }}
          >
            <i
              className={
                "mx-auto block w-[2px] rounded-full " +
                (index % 3 ? "h-[4px]" : "h-2")
              }
              style={{
                backgroundColor:
                  index <= level * 3
                    ? "var(--foreground)"
                    : "var(--muted-foreground)",
                opacity: index <= level * 3 ? 0.85 : 0.32,
              }}
            />
          </i>
        ))}
        <span
          id={valueId}
          className="relative grid size-[76px] place-items-center rounded-full border border-neutral-500 bg-[linear-gradient(145deg,#575a60,#272a2f_60%,#1c1d21)] font-mono text-2xl text-white shadow-[inset_0_1px_2px_#ffffff50,0_3px_5px_#0004,0_7px_11px_-5px_#0006]"
        >
          {level}
          <span
            ref={arrow}
            aria-hidden
            className="absolute inset-1.5 rounded-full motion-safe:transition-transform"
            style={{ transform: "rotate(" + rotation(level) + "deg)" }}
          >
            <i className="mx-auto block h-2 w-[3px] rounded bg-[#e4eae7]" />
          </span>
        </span>
      </span>
      <span id={labelId} className="text-xs font-medium text-muted-foreground">
        {label}
      </span>
      <input
        type="range"
        aria-labelledby={valueId + " " + labelId}
        disabled={disabled}
        min={MIN}
        max={MAX}
        step={1}
        value={level}
        className="absolute top-0 left-1/2 size-[116px] -translate-x-1/2 touch-none cursor-grab opacity-0 active:cursor-grabbing disabled:cursor-default"
        onPointerDown={(event) => {
          if (disabled || !event.isPrimary || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.focus();
          const angle = pointerAngle(event);
          grip.current = {
            id: event.pointerId,
            angle: angle ?? Number.NaN,
            notch: level,
          };
          paint(level, true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const drag = grip.current;
          if (!drag || drag.id !== event.pointerId) return;
          const angle = pointerAngle(event);
          if (angle === null) {
            drag.angle = Number.NaN;
            return;
          }
          if (Number.isFinite(drag.angle)) {
            const turn = ((angle - drag.angle + 540) % 360) - 180;
            if (Math.abs(turn) <= MAX_STEP) {
              drag.notch = clamp(drag.notch + turn / STEP);
              commit(drag.notch);
            }
          }
          drag.angle = angle;
          paint(drag.notch, true);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onDoubleClick={() => {
          if (disabled) return;
          grip.current = null;
          commit(defaultValue);
        }}
        onChange={(event) => {
          if (disabled || grip.current) return;
          commit(Number(event.target.value));
        }}
      />
    </label>
  );
}
