"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { Clock3, Phone, PhoneOff } from "lucide-react";
import { cn } from "@/lib/utils";

const pressSpring = {
  type: "spring",
  stiffness: 520,
  damping: 18,
  mass: 1,
} as const;

const activities = [
  { id: "idle", label: "Покой", width: 126, height: 36 },
  { id: "timer", label: "Таймер", width: 230, height: 36 },
  { id: "upload", label: "Экспорт", width: 290, height: 56 },
  { id: "call", label: "Звонок", width: 340, height: 84 },
] as const;

type ActivityId = (typeof activities)[number]["id"];

function callInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toLocaleUpperCase();
}

function ActivityContent({ id, title }: { id: ActivityId; title: string }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (id !== "timer" && id !== "upload") return;
    const start = performance.now();
    const end = id === "timer" ? 299000 : 2400;
    const timer = setInterval(
      () => {
        const ms = Math.min(end, performance.now() - start);
        setElapsed(ms);
        if (ms >= end) clearInterval(timer);
      },
      id === "timer" ? 1000 : 80,
    );
    return () => clearInterval(timer);
  }, [id]);
  switch (id) {
    case "idle":
      return (
        <span aria-hidden className="flex items-center justify-center gap-1.5">
          <i className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
          <span className="text-xs font-semibold">Takt Studio</span>
        </span>
      );
    case "timer": {
      const seconds = 299 - Math.floor(elapsed / 1000);
      return (
        <>
          <span className="flex items-center gap-2">
            <Clock3 size={16} />
            Фокус
          </span>
          <span className="font-mono tabular-nums">
            {String(Math.floor(seconds / 60)).padStart(2, "0")}:
            {String(seconds % 60).padStart(2, "0")}
          </span>
        </>
      );
    }
    case "upload": {
      const progress = Math.round(elapsed / 24);
      return (
        <>
          <div className="size-8 shrink-0 -rotate-90">
            <svg
              className="size-full"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden
            >
              <circle
                cx="16"
                cy="16"
                r="12"
                stroke="currentColor"
                opacity=".15"
                strokeWidth="3"
              />
              <circle
                cx="16"
                cy="16"
                r="12"
                pathLength="100"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="100"
                strokeDashoffset={100 - progress}
                className="text-emerald-600 dark:text-emerald-400"
              />
            </svg>
          </div>
          <span className="grid flex-1 text-left">
            <b>{progress === 100 ? "Экспорт готов" : "Экспорт макета"}</b>
            <small className="text-muted-foreground">Studio.fig</small>
          </span>
          <span className="font-mono tabular-nums">{progress}%</span>
        </>
      );
    }
    case "call": {
      const name = title.trim() || "Звонок";
      return (
        <>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-sm text-background">
            {callInitials(name)}
          </span>
          <span className="grid flex-1 text-left">
            <b>{name}</b>
            <small className="text-muted-foreground">Входящий звонок</small>
          </span>
        </>
      );
    }
    default: {
      const exhaustive: never = id;
      return exhaustive;
    }
  }
}

export function MorphIsland({
  className,
  title = "Фокус",
  index: indexProp,
  onIndexChange,
  onCall,
}: {
  className?: string;
  title?: string;
  index?: number;
  onIndexChange?: (index: number) => void;
  onCall?: (accepted: boolean) => void;
}) {
  const onIndexChangeRef = useRef(onIndexChange);
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const reduced = useReducedMotion();
  const shown = indexProp ?? index;
  const current = activities[shown] ?? activities[0];
  useEffect(() => {
    onIndexChangeRef.current = onIndexChange;
  }, [onIndexChange]);
  const firstCycle = useRef(true);
  const area = useRef(activities[0].width * activities[0].height);
  const width = useSpring(activities[0].width, {
    stiffness: 380,
    damping: 24,
    mass: 1,
  });
  const height = useMotionValue<number>(activities[0].height);
  const blur = useMotionValue(0);
  const scale = useMotionValue(1);
  const content = useRef<HTMLDivElement>(null);
  const velocity = useVelocity(height);
  const shapeWidth = useTransform(
    [width, velocity],
    ([currentWidth, currentVelocity]: number[]) =>
      currentWidth *
      (1 + Math.max(-0.05, Math.min(0.05, -currentVelocity / 7000))),
  );
  const radius = useTransform(height, (value) => Math.min(value / 2, 32));
  useMotionValueEvent(blur, "change", (value) => {
    if (content.current) content.current.style.filter = "blur(" + value + "px)";
  });
  useEffect(() => {
    const target = activities[shown] ?? activities[0];
    const nextArea = target.width * target.height;
    const growing = nextArea > area.current;
    area.current = nextArea;
    if (reduced) {
      width.jump(target.width);
      height.jump(target.height);
      blur.set(0);
      scale.jump(1);
      if (content.current) content.current.style.filter = "none";
      return;
    }
    width.set(target.width);
    animate(height, target.height, {
      type: "spring",
      stiffness: growing ? 300 : 390,
      damping: 22,
    });
    blur.set(5);
    animate(blur, 0, { duration: 0.22, ease: "easeOut" });
  }, [blur, height, reduced, scale, shown, width]);
  useEffect(() => {
    if (!auto || reduced) return;
    const delay = firstCycle.current ? 600 : 2800;
    const timeout = window.setTimeout(() => {
      firstCycle.current = false;
      const next = (shown + 1) % activities.length;
      if (indexProp === undefined) setIndex(next);
      onIndexChangeRef.current?.(next);
    }, delay);
    return () => window.clearTimeout(timeout);
  }, [auto, indexProp, reduced, shown]);
  function press(target: number) {
    if (!reduced) animate(scale, target, pressSpring);
  }
  function select(next: number) {
    setAuto(false);
    if (indexProp === undefined) setIndex(next);
    onIndexChange?.(next);
  }
  const trigger = useRef<HTMLButtonElement>(null);
  function answer(accepted: boolean) {
    select(0);
    trigger.current?.focus();
    onCall?.(accepted);
  }
  return (
    <div
      className={cn(
        "grid w-[360px] max-w-full justify-items-center gap-3 px-2",
        className,
      )}
      onFocusCapture={() => setAuto(false)}
    >
      <div className="grid h-24 w-full place-items-center">
        <motion.div
          className="relative max-w-full overflow-hidden bg-card text-card-foreground shadow-[0_3px_14px_#0002] ring-1 ring-foreground/10"
          style={{
            width: reduced ? current.width : shapeWidth,
            height: reduced ? current.height : height,
            borderRadius: reduced ? Math.min(current.height / 2, 32) : radius,
            scale: reduced ? 1 : scale,
          }}
        >
          <button
            ref={trigger}
            type="button"
            aria-label={"Следующее состояние. " + current.label}
            onClick={() => select((shown + 1) % activities.length)}
            onPointerDown={() => press(0.96)}
            onPointerUp={() => press(1)}
            onPointerLeave={() => press(1)}
            onPointerCancel={() => press(1)}
            className="absolute inset-0 rounded-[inherit] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-foreground/60"
          />
          <div
            ref={content}
            key={current.id}
            className={cn(
              "pointer-events-none absolute inset-0 flex items-center justify-between gap-2 px-4 text-sm font-medium",
              current.id === "idle" && "justify-center!",
              current.id === "call" && "pr-24",
            )}
          >
            <ActivityContent id={current.id} title={title} />
          </div>
          {current.id === "call" ? (
            <div className="absolute inset-y-0 right-3 flex items-center gap-1">
              <button
                type="button"
                aria-label="Отклонить звонок"
                onClick={() => answer(false)}
                className="grid size-9 place-items-center rounded-full bg-muted"
              >
                <PhoneOff size={16} />
              </button>
              <button
                type="button"
                aria-label="Принять звонок"
                onClick={() => answer(true)}
                className="grid size-9 place-items-center rounded-full bg-emerald-700 text-white"
              >
                <Phone size={16} />
              </button>
            </div>
          ) : null}
        </motion.div>
      </div>
      <div
        role="group"
        aria-label="Состояния острова"
        className="flex flex-wrap justify-center gap-1"
      >
        {activities.map((item, i) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={i === shown}
            onClick={() => select(i)}
            className="rounded-full px-2.5 py-1.5 text-xs font-medium text-foreground/70 aria-pressed:bg-card aria-pressed:text-card-foreground aria-pressed:shadow-sm"
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
