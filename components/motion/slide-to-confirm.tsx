// Ported from Kokonut UI (https://kokonutui.com/docs/buttons/slide-to-confirm).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { useActionFocus } from "@/lib/takt-focus";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Check, ChevronsRight, RotateCcw } from "lucide-react";

type ConfirmationPhase = "idle" | "choosing" | "pending" | "done" | "failed";

export function SlideToConfirm({
  className,
  label = "Подтверждение",
  disabled = false,
  onConfirm,
  onReset,
}: {
  className?: string;
  label?: string;
  disabled?: boolean;
  onConfirm?: () => void | Promise<void>;
  onReset?: () => void;
}) {
  const { root, focusAfterRender } = useActionFocus<HTMLDivElement>();
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<ConfirmationPhase>("idle");
  const done = phase === "done";
  const locked = phase === "pending" || done;
  const range = useRef<HTMLInputElement>(null);
  const thumb = useRef<HTMLElement>(null);
  const submitted = useRef(false);
  const drag = useRef<{
    id: number;
    startX: number;
    startY: number;
    origin: number;
    initial: number;
    width: number;
    end: number;
    moving: boolean;
  } | null>(null);

  function cancelDrag() {
    if (!drag.current) return;
    setProgress(drag.current.initial);
    drag.current = null;
  }

  useEffect(() => {
    window.addEventListener("blur", cancelDrag);
    return () => window.removeEventListener("blur", cancelDrag);
  }, []);

  function finish() {
    focusAfterRender("[data-reset-confirm]");
    setPhase("done");
    setProgress(100);
  }
  function fail() {
    submitted.current = false;
    focusAfterRender("[data-start-confirm]");
    setProgress(0);
    setPhase("failed");
  }
  function confirm() {
    if (disabled || submitted.current) return;
    submitted.current = true;
    drag.current = null;
    let result: void | Promise<void>;
    try {
      result = onConfirm?.();
    } catch {
      fail();
      return;
    }
    if (result && typeof result.then === "function") {
      focusAfterRender("[data-pending-confirm]");
      setPhase("pending");
      void result.then(finish, fail);
    } else {
      finish();
    }
  }

  function advance(event: PointerEvent<HTMLDivElement>, release = false) {
    const grip = drag.current;
    if (disabled || submitted.current || !grip || grip.id !== event.pointerId) return;
    const dx = event.clientX - grip.startX;
    if (!grip.moving) {
      if (dx < 5 || dx < Math.abs(event.clientY - grip.startY)) return;
      grip.moving = true;
    }
    const distance = Math.max(0, Math.min(grip.width, grip.origin + dx));
    const tolerance = Math.min(16, grip.width * 0.1);
    const nearEnd = distance >= grip.width - tolerance || event.clientX >= grip.end - tolerance;
    const minimumSwipe = Math.min(28, grip.width * 0.22, Math.max(5, grip.width * (1 - grip.initial / 100)));
    if (release) {
      const bounds = event.currentTarget.getBoundingClientRect();
      const withinTrack = event.clientX <= bounds.right &&
        event.clientY >= bounds.top && event.clientY <= bounds.bottom;
      if (nearEnd && withinTrack && dx >= minimumSwipe) confirm();
      return;
    }
    setProgress(Math.min(99, Math.round(distance / grip.width * 100)));
  }

  function cancelChoice() {
    focusAfterRender("[data-start-confirm]");
    setPhase("idle");
  }

  return (
    <div
      ref={root}
      className={cn("relative w-60 max-w-full", className)}
      onKeyDown={(event) => {
        if (phase === "choosing" && event.key === "Escape") {
          event.stopPropagation();
          cancelChoice();
        }
      }}
    >
      <div
        className="relative grid h-[54px] touch-pan-y select-none place-items-center overflow-hidden rounded-full border border-foreground/15 bg-card text-card-foreground shadow-sm focus-within:outline-2 focus-within:outline-offset-4"
        onPointerDown={(e) => {
          if (disabled || !e.isPrimary || e.button !== 0 ||
              phase === "choosing" || submitted.current || drag.current)
            return;
          const knob = thumb.current;
          const track = knob?.parentElement;
          if (!knob || !track) return;
          const bounds = knob.getBoundingClientRect();
          const rail = track.getBoundingClientRect();
          if (rail.width <= 0) return;
          const onThumb = e.clientX >= bounds.left - 5 && e.clientX <= bounds.right + 5;
          const firstCenter = rail.left + bounds.width / 2;
          e.preventDefault();
          range.current?.focus({ preventScroll: true });
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            id: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            origin: onThumb
              ? rail.width * progress / 100
              : Math.max(0, Math.min(rail.width, e.clientX - firstCenter)),
            initial: progress,
            width: rail.width,
            end: firstCenter + rail.width,
            moving: false,
          };
        }}
        onPointerMove={(event) => advance(event)}
        onPointerUp={(event) => {
          if (drag.current?.id !== event.pointerId) return;
          advance(event, true);
          cancelDrag();
        }}
        onPointerCancel={(event) => {
          if (drag.current?.id === event.pointerId) cancelDrag();
        }}
        onLostPointerCapture={(event) => {
          if (drag.current?.id === event.pointerId) cancelDrag();
        }}
      >
        <span
          aria-hidden
          className="absolute inset-0 origin-left rounded-full bg-primary/15"
          style={{ transform: "scaleX(" + progress / 100 + ")" }}
        />
        <i
          aria-hidden
          className="pointer-events-none absolute inset-y-4 right-5 w-px border-l border-dashed border-foreground/25"
        />
        <span className="relative text-xs font-semibold" role="status" data-pending-confirm tabIndex={-1}>
          {done ? "Подтверждено" : phase === "pending" ? "Подтверждаем…" : "Сдвиньте вправо"}
        </span>
        <span className="pointer-events-none absolute inset-x-[5px] top-[5px] mr-11">
          <span className="absolute inset-0" style={{ transform: "translateX(" + progress + "%)" }}>
          <i
            ref={thumb}
            className={
              "pointer-events-auto absolute left-0 grid size-11 touch-none cursor-grab place-items-center rounded-full shadow-md active:cursor-grabbing " +
              (done ? "bg-emerald-700 text-white" : "bg-primary text-primary-foreground")
            }
          >
            {done ? <Check size={18} /> : <ChevronsRight size={19} />}
          </i>
          </span>
        </span>
        <input
          ref={range}
          type="range"
          min="0"
          max="100"
          aria-label={label}
          aria-valuetext={done ? "Подтверждено" : progress + "%"}
          disabled={locked || disabled || phase === "choosing"}
          className="pointer-events-none absolute inset-0 h-full w-full opacity-0"
          value={progress}
          onBlur={cancelDrag}
          onKeyDown={(event) => {
            if (event.key === "Escape") cancelDrag();
          }}
          onChange={(e) => {
            if (disabled || drag.current || submitted.current) return;
            const value = Number(e.target.value);
            if (value === 100) confirm();
            else setProgress(value);
          }}
        />
      </div>
      {done && (
        <button
          type="button"
          aria-label="Сбросить подтверждение"
          data-reset-confirm
          disabled={disabled}
          className="absolute top-[27px] left-2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground disabled:opacity-40"
          onClick={() => {
            if (disabled) return;
            submitted.current = false;
            setPhase("idle");
            focusAfterRender("input");
            setProgress(0);
            onReset?.();
          }}
        >
          <RotateCcw size={14} />
        </button>
      )}
      {!locked && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1">
          {phase === "choosing" ? (
            <>
              <button
                type="button"
                data-commit-confirm
                disabled={disabled}
                className="min-h-8 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground disabled:opacity-40"
                onClick={confirm}
              >
                Подтвердить
              </button>
              <button
                type="button"
                className="min-h-8 rounded-md px-3 text-xs font-medium underline underline-offset-2"
                onClick={cancelChoice}
              >
                Отмена
              </button>
            </>
          ) : (
            <button
              type="button"
              data-start-confirm
              disabled={disabled}
              className="min-h-8 rounded-md px-3 text-xs font-medium underline underline-offset-2 disabled:opacity-40"
              onClick={() => {
                cancelDrag();
                focusAfterRender("[data-commit-confirm]");
                setPhase("choosing");
              }}
            >
              {phase === "failed" ? "Повторить подтверждение" : "Подтвердить без жеста"}
            </button>
          )}
        </div>
      )}
      {phase === "failed" && (
        <p role="alert" className="mt-1 text-center text-xs text-destructive">Не удалось подтвердить</p>
      )}
    </div>
  );
}
