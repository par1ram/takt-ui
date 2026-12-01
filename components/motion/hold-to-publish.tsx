"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

type Phase = "idle" | "holding" | "pending" | "published" | "error";

function accessibleName(phase: Phase, label: string) {
  switch (phase) {
    case "idle":
    case "holding":
      return label + " Удерживайте";
    case "pending":
      return "Публикуем";
    case "published":
      return "Опубликовано";
    case "error":
      return "Не удалось опубликовать";
    default: {
      const unexpected: never = phase;
      void unexpected;
      return label;
    }
  }
}

function instruction(phase: Phase, label: string) {
  switch (phase) {
    case "idle":
    case "holding":
      return "Удерживайте";
    case "pending":
      return "Публикуем";
    case "published":
      return "Опубликовано";
    case "error":
      return "Не удалось опубликовать";
    default: {
      const unexpected: never = phase;
      void unexpected;
      return label;
    }
  }
}

export function HoldToPublish({
  className,
  duration = 1200,
  label = "Опубликовать",
  onPublish,
}: {
  className?: string;
  duration?: number;
  label?: string;
  onPublish?: () => void | Promise<void>;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const tick = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const phaseRef = useRef(phase);
  const attempt = useRef(0);
  const started = useRef(0);
  const progressNode = useRef<HTMLSpanElement>(null);
  const publishRef = useRef(onPublish);
  const reducedMotion = useReducedMotion() === true;
  const holdMs = Number.isFinite(duration) ? Math.max(0, duration) : 1200;
  useEffect(() => {
    publishRef.current = onPublish;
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
    if (tick.current !== undefined) clearInterval(tick.current);
    tick.current = undefined;
  }
  function clearTimer() {
    clearTimeout(timeout.current);
    timeout.current = undefined;
  }
  function change(next: Phase) {
    phaseRef.current = next;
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
    if (phase === "pending" || phase === "published") {
      paint(1);
      return;
    }
    paint(null);
  }, [phase, holdMs]);
  useEffect(() => {
    function visibility() {
      if (document.hidden && phaseRef.current === "holding") {
        attempt.current += 1;
        clearTimer();
        stopTick();
        phaseRef.current = "idle";
        setPhase("idle");
      }
    }
    function blur() {
      if (phaseRef.current !== "holding") return;
      attempt.current += 1;
      clearTimer();
      stopTick();
      phaseRef.current = "idle";
      setPhase("idle");
    }
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      attempt.current += 1;
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
      clearTimer();
      stopTick();
      phaseRef.current = "idle";
      setPhase("idle");
    };
  }, []);
  async function finish(id: number) {
    change("pending");
    try {
      await publishRef.current?.();
      if (attempt.current !== id || phaseRef.current !== "pending") return;
      change("published");
      timeout.current = setTimeout(() => {
        if (attempt.current !== id) return;
        change("idle");
      }, 1700);
    } catch {
      if (attempt.current !== id || phaseRef.current !== "pending") return;
      change("error");
      timeout.current = setTimeout(() => {
        if (attempt.current !== id) return;
        change("idle");
      }, 2200);
    }
  }
  function begin() {
    if (phaseRef.current !== "idle") return;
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
    timeout.current = setTimeout(() => {
      stopTick();
      paint(1);
      void finish(id);
    }, holdMs);
  }
  function cancel() {
    if (phaseRef.current !== "holding") return;
    attempt.current += 1;
    clearTimer();
    stopTick();
    change("idle");
  }
  const published = phase === "published";
  const covered =
    phase === "pending" ||
    phase === "published" ||
    (phase === "holding" && !reducedMotion);
  return (
    <motion.button
      type="button"
      initial={false}
      aria-label={accessibleName(phase, label)}
      animate={{
        scale: phase === "holding" && !reducedMotion ? 0.97 : 1,
      }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { type: "spring", stiffness: 240, damping: 27 }
      }
      className={cn(
        "relative grid h-14 max-w-full touch-none place-items-center overflow-hidden rounded-full border border-foreground/10 bg-card font-medium text-card-foreground shadow-md select-none",
        published ? "bg-primary px-5 text-primary-foreground" : "w-[220px]",
        className,
      )}
      onPointerDown={(event) => {
        if (event.isPrimary && event.button === 0) {
          event.currentTarget.setPointerCapture(event.pointerId);
          begin();
        }
      }}
      onPointerCancel={cancel}
      onLostPointerCapture={cancel}
      onPointerUp={cancel}
      onBlur={cancel}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (!event.repeat) begin();
        }
      }}
      onKeyUp={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          cancel();
        }
      }}
    >
      {published ? (
        <span className="relative z-10 flex items-center gap-2">
          <Check aria-hidden size={18} />
          Опубликовано
        </span>
      ) : (
        <span className="relative z-10 flex items-center gap-2 whitespace-nowrap px-4">
          {phase === "error" ? null : <Upload size={16} aria-hidden />}
          <span
            className={cn(
              "grid text-left leading-tight",
              covered && "text-primary-foreground",
            )}
          >
            <span>
              {phase === "idle" || phase === "holding"
                ? label + " "
                : instruction(phase, label)}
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
            className="min-w-8 text-right font-mono text-[10px] tabular-nums"
          />
        </span>
      )}
      <span
        aria-hidden
        data-fill={covered ? "full" : "empty"}
        className={cn(
          "absolute inset-y-0 left-0 bg-primary motion-safe:transition-[clip-path] motion-reduce:transition-none! motion-reduce:duration-0!",
          covered ? "w-full" : "w-0",
        )}
        style={{
          clipPath: covered ? "inset(0)" : "inset(0 100% 0 0)",
          transitionDuration:
            phase === "holding" && !reducedMotion ? holdMs + "ms" : "0ms",
          transitionTimingFunction: "linear",
        }}
      />
    </motion.button>
  );
}
