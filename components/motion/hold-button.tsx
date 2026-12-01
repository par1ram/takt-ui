// Ported from Kokonut UI (https://kokonutui.com/docs/buttons/hold-button).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Fingerprint } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type Phase = "idle" | "holding" | "pending" | "done" | "error";

function accessibleName(phase: Phase, label: string) {
  switch (phase) {
    case "idle":
    case "holding":
      return label + " Удерживайте";
    case "pending":
      return "Выполняется";
    case "done":
      return "Подтверждено";
    case "error":
      return "Ошибка подтверждения";
    default: {
      const unexpected: never = phase;
      void unexpected;
      return label;
    }
  }
}

function instruction(phase: Phase) {
  switch (phase) {
    case "idle":
    case "holding":
      return "Удерживайте";
    case "pending":
      return "Выполняется";
    case "done":
      return "Подтверждено";
    case "error":
      return "Ошибка подтверждения";
    default: {
      const unexpected: never = phase;
      void unexpected;
      return "";
    }
  }
}

export function HoldButton({
  className,
  label = "Подтвердить",
  onConfirm,
  duration = 800,
  resetAfter = 1400,
  disabled = false,
}: {
  className?: string;
  label?: string;
  onConfirm?: () => void | Promise<void>;
  duration?: number;
  resetAfter?: number;
  disabled?: boolean;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const state = useRef(phase);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const attempt = useRef(0);
  const started = useRef(0);
  const progressNode = useRef<HTMLSpanElement>(null);
  const confirmRef = useRef(onConfirm);
  const resetRef = useRef(resetAfter);
  const disabledRef = useRef(disabled);
  const reducedMotion = useReducedMotion() === true;
  const holdMs = Number.isFinite(duration) ? Math.max(0, duration) : 800;
  useEffect(() => {
    confirmRef.current = onConfirm;
    resetRef.current = resetAfter;
    disabledRef.current = disabled;
  });

  function paint(ratio: number | null) {
    const node = progressNode.current;
    if (!node) return;
    if (ratio === null) {
      node.textContent = "";
      node.setAttribute("aria-valuenow", "0");
      node.setAttribute("aria-valuetext", "0%");
      return;
    }
    const percent = Math.max(0, Math.min(100, Math.round(ratio * 100)));
    node.textContent = percent + "%";
    node.setAttribute("aria-valuenow", String(percent));
    node.setAttribute("aria-valuetext", percent + "%");
  }
  function stopTick() {
    if (tick.current !== null) clearInterval(tick.current);
    tick.current = null;
  }
  function clearTimer() {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }
  function change(next: Phase) {
    state.current = next;
    setPhase(next);
  }
  useEffect(() => {
    if (phase === "holding") {
      const ratio =
        holdMs === 0
          ? 1
          : Math.min(1, (performance.now() - started.current) / holdMs);
      paint(ratio);
      return;
    }
    if (phase === "pending" || phase === "done") {
      paint(1);
      return;
    }
    paint(null);
  }, [phase, holdMs]);
  useEffect(() => {
    function interrupt() {
      if (state.current === "holding") {
        attempt.current += 1;
        clearTimer();
        stopTick();
        state.current = "idle";
        setPhase("idle");
      }
    }
    function visibility() {
      if (document.hidden) interrupt();
    }
    window.addEventListener("blur", interrupt);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      attempt.current += 1;
      window.removeEventListener("blur", interrupt);
      document.removeEventListener("visibilitychange", visibility);
      clearTimer();
      stopTick();
      state.current = "idle";
      setPhase("idle");
    };
  }, []);
  async function finish(id: number) {
    change("pending");
    try {
      await confirmRef.current?.();
      if (attempt.current !== id || state.current !== "pending") return;
      change("done");
      timer.current = setTimeout(() => {
        if (attempt.current !== id) return;
        change("idle");
      }, Math.max(0, resetRef.current));
    } catch {
      if (attempt.current !== id || state.current !== "pending") return;
      change("error");
    }
  }
  function start() {
    if (disabledRef.current) return;
    if (state.current === "error") {
      change("idle");
      return;
    }
    if (state.current !== "idle") return;
    const id = attempt.current;
    started.current = performance.now();
    change("holding");
    paint(0);
    stopTick();
    tick.current = setInterval(() => {
      const ratio =
        holdMs === 0
          ? 1
          : Math.min(1, (performance.now() - started.current) / holdMs);
      paint(ratio);
    }, 50);
    timer.current = setTimeout(() => {
      stopTick();
      paint(1);
      void finish(id);
    }, holdMs);
  }
  function cancel() {
    if (state.current !== "holding") return;
    attempt.current += 1;
    clearTimer();
    stopTick();
    change("idle");
  }
  useEffect(() => {
    if (!disabled || state.current !== "holding") return;
    attempt.current += 1;
    clearTimer();
    stopTick();
    state.current = "idle";
    setPhase("idle");
  }, [disabled]);
  const covered =
    phase === "pending" ||
    phase === "done" ||
    (phase === "holding" && !reducedMotion);
  return (
    <button
      type="button"
      aria-label={accessibleName(phase, label)}
      disabled={disabled || phase === "pending"}
      className={cn(
        "relative inline-flex h-12 min-w-44 cursor-pointer touch-none items-center justify-center gap-2.5 overflow-hidden rounded-full border border-foreground/15 bg-card px-5 text-sm font-semibold text-card-foreground shadow-sm select-none",
        className,
      )}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start();
      }}
      onContextMenu={(event) => event.preventDefault()}
      onPointerUp={cancel}
      onLostPointerCapture={cancel}
      onPointerCancel={cancel}
      onBlur={cancel}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (!event.repeat) start();
        }
      }}
      onKeyUp={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          cancel();
        }
      }}
    >
      {phase === "done" ? <Check size={18} aria-hidden /> : <Fingerprint size={18} aria-hidden />}
      <span
        className={cn(
          "relative z-10 grid text-left leading-tight",
          covered && "text-primary-foreground",
        )}
      >
        <span>
          {phase === "idle" || phase === "holding" ? label + " " : instruction(phase)}
        </span>
        {phase === "idle" || phase === "holding" ? (
          <span className="text-[10px] font-normal">Удерживайте</span>
        ) : null}
      </span>
      <span
        ref={progressNode}
        role="progressbar"
        aria-label="Прогресс"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        aria-valuetext="0%"
        className="relative z-10 min-w-8 text-right font-mono text-[10px] font-normal tabular-nums"
      />
      <span
        aria-hidden
        data-fill={covered ? "full" : "empty"}
        className={cn(
          "absolute inset-y-0 left-0 bg-primary motion-safe:transition-[clip-path] motion-reduce:transition-none! motion-reduce:duration-0!",
          covered ? "w-full" : "w-0",
        )}
        style={{
          clipPath: covered ? "inset(0)" : "inset(0 100% 0 0)",
          transitionTimingFunction: "linear",
          transitionDuration:
            phase === "holding" && !reducedMotion ? holdMs + "ms" : "0ms",
        }}
      />
    </button>
  );
}
