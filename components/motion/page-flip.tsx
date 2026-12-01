// Ported from Kokonut UI (https://kokonutui.com/docs/cards/page-flip).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const queueLimit = 1;

type FlipState = {
  index: number;
  previous: number;
  direction: number;
  revision: number;
  turning: boolean;
  queued: number;
};

function Sheet({
  title,
  index,
  total,
  illustrated,
}: {
  title: string;
  index: number;
  total: number;
  illustrated: boolean;
}) {
  return (
    <span
      className={
        "absolute inset-0 flex flex-col justify-between px-3 py-3 text-left " +
        (illustrated
          ? "bg-[#eff0e8] text-[#233b32]"
          : "bg-[#e1e5da] text-[#41564c]")
      }
    >
      <span className="font-mono text-[9px] tabular-nums">
        {(illustrated ? index + 1 + " / " + total : "TAKT") + " "}
      </span>
      {illustrated ? (
        <strong className="line-clamp-2 font-serif text-lg leading-tight">
          {title + " "}
        </strong>
      ) : (
        <span aria-hidden className="grid aspect-square place-items-center">
          <span
            className={
              "block size-9 border border-current " +
              (index % 3 === 0
                ? "rounded-full"
                : index % 3 === 1
                  ? "rotate-45"
                  : "rounded-[50%_0]")
            }
          />
        </span>
      )}
    </span>
  );
}

export function PageFlip({
  className,
  pages = ["Форма", "Ритм", "Воздух"],
  index: indexProp,
  onIndexChange,
}: {
  className?: string;
  pages?: string[];
  index?: number;
  onIndexChange?: (index: number) => void;
}) {
  const [state, setState] = useState<FlipState>({
    index: 0,
    previous: 0,
    direction: 1,
    revision: 0,
    turning: false,
    queued: 0,
  });
  const [trackedIndex, setTrackedIndex] = useState(indexProp);
  const reduced = useReducedMotion() === true;
  const total = pages.length;
  if (indexProp !== undefined && trackedIndex !== indexProp) {
    setTrackedIndex(indexProp);
    setState((current) =>
      current.index === indexProp && !current.turning
        ? current
        : {
            ...current,
            index: indexProp,
            previous: current.index,
            turning: false,
            queued: 0,
          },
    );
  }
  if (!total) {
    return (
      <span role="status" className={cn("text-sm text-muted-foreground", className)}>
        Страниц нет
      </span>
    );
  }
  const idx = Math.min(total - 1, Math.max(0, indexProp ?? state.index));
  const prev = Math.min(state.previous, total - 1);
  const forward = state.direction > 0;
  const moving = state.turning && !reduced;
  const spoken =
    "Страница " + (idx + 1) + " из " + total + ", " + pages[idx];
  const label =
    "TAKT " + (idx + 1) + " / " + total + " " + pages[idx] + ", " + spoken;
  function nextSheet(current: FlipState, direction: number, queued: number): FlipState {
    const from = Math.min(current.index, total - 1);
    return {
      index: (from + direction + total) % total,
      previous: from,
      direction,
      revision: current.revision + 1,
      turning: !reduced,
      queued,
    };
  }
  function turn(direction: number) {
    if (total < 2 || (direction !== 1 && direction !== -1)) return;
    let committed: number | null = null;
    setState((current) => {
      if (current.turning && !reduced) {
        const queued = Math.max(
          -queueLimit,
          Math.min(queueLimit, current.queued + direction),
        );
        if (queued === current.queued) return current;
        return { ...current, queued };
      }
      const next = nextSheet(current, direction, 0);
      committed = next.index;
      return next;
    });
    if (committed !== null) onIndexChange?.(committed);
  }
  function finish(revision: number) {
    setState((current) => {
      if (current.revision !== revision || !current.turning) return current;
      if (!current.queued) return { ...current, turning: false };
      const direction = current.queued > 0 ? 1 : -1;
      return nextSheet(current, direction, current.queued - direction);
    });
  }
  function sheet(i: number, right: boolean) {
    return (
      <Sheet index={i} total={total} title={pages[i]} illustrated={right} />
    );
  }
  return (
    <span className="contents">
      <span role="status" className="sr-only">
        {spoken}
      </span>
      <button
        type="button"
        aria-label={label}
        data-queued={state.queued}
        onClick={() => turn(1)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            turn(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        className={cn(
          "relative block h-[132px] w-[204px] rounded-md bg-[#355246] p-[3px] shadow-[0_3px_0_#bec2b6,0_8px_18px_#0003] [perspective:720px]",
          className,
        )}
      >
        <span aria-hidden className="absolute inset-[3px] [transform-style:preserve-3d]">
          <span className="absolute inset-y-0 left-0 w-1/2 overflow-hidden rounded-l-sm">
            {sheet(moving && forward ? prev : idx, false)}
          </span>
          <span className="absolute inset-y-0 right-0 w-1/2 overflow-hidden rounded-r-sm">
            {sheet(moving && !forward ? prev : idx, true)}
          </span>
          <i className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-black/12" />
          {moving ? (
            <motion.span
              key={state.revision}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: forward ? -180 : 180 }}
              transition={{ duration: 0.64, ease: [0.4, 0.02, 0.23, 1] }}
              onAnimationComplete={() => finish(state.revision)}
              className={
                "absolute inset-y-0 z-10 w-1/2 [transform-style:preserve-3d] " +
                (forward ? "right-0 origin-left" : "left-0 origin-right")
              }
            >
              <span className="absolute inset-0 overflow-hidden rounded-sm backface-hidden">
                {sheet(prev, forward)}
              </span>
              <span className="absolute inset-0 rotate-y-180 overflow-hidden rounded-sm backface-hidden">
                {sheet(idx, !forward)}
              </span>
            </motion.span>
          ) : null}
        </span>
      </button>
    </span>
  );
}
