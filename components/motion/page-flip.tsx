// Ported from Kokonut UI (https://kokonutui.com/docs/cards/page-flip).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";

import { useLayoutEffect, useRef, useState } from "react";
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

function face(pages: string[], index: number, illustrated: boolean) {
  return (
    <Sheet
      index={index}
      total={pages.length}
      title={pages[index] ?? ""}
      illustrated={illustrated}
    />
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
  const pagesKey = pages.join("\0");
  const [seenPages, setSeenPages] = useState(pagesKey);
  const [trackedIndex, setTrackedIndex] = useState(indexProp);
  const preference = useReducedMotion();
  const reduced = preference !== false;
  const emptyRef = useRef<HTMLSpanElement>(null);
  const held = useRef(false);
  const pagesChanged = seenPages !== pagesKey;
  if (pagesChanged) {
    setSeenPages(pagesKey);
    setTrackedIndex(indexProp);
    setState((current) => ({
      index: 0,
      previous: 0,
      direction: 1,
      revision: current.revision,
      turning: false,
      queued: 0,
    }));
  } else if (indexProp !== undefined && trackedIndex !== indexProp) {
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
  const view = pagesChanged
    ? {
        index: 0,
        previous: 0,
        direction: 1,
        revision: state.revision,
        turning: false,
        queued: 0,
      }
    : state;
  const total = pages.length;
  useLayoutEffect(() => {
    if (total > 0 || !held.current) return;
    emptyRef.current?.focus();
  }, [total]);
  if (!total) {
    return (
      <span
        ref={emptyRef}
        tabIndex={0}
        role="status"
        className={cn(
          "rounded text-sm text-muted-foreground outline-offset-2 focus-visible:outline-2",
          className,
        )}
      >
        Страниц нет
      </span>
    );
  }
  const idx = Math.min(total - 1, Math.max(0, indexProp ?? view.index));
  const prev = Math.min(view.previous, total - 1);
  const forward = view.direction > 0;
  const moving = view.turning && !reduced;
  const spoken = "Страница " + (idx + 1) + " из " + total + ", " + pages[idx];
  const label = "TAKT " + (idx + 1) + " / " + total + " " + pages[idx];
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
  function cancel() {
    let restored: number | null = null;
    setState((current) => {
      if (!current.turning) return current;
      restored = current.previous;
      return { ...current, index: current.previous, turning: false, queued: 0 };
    });
    if (restored !== null) onIndexChange?.(restored);
  }
  function finish(revision: number) {
    setState((current) => {
      if (current.revision !== revision || !current.turning) return current;
      if (!current.queued) return { ...current, turning: false };
      const direction = current.queued > 0 ? 1 : -1;
      return nextSheet(current, direction, current.queued - direction);
    });
  }
  return (
    <button
      type="button"
      aria-label={label}
      data-queued={view.queued}
      onFocus={() => {
        held.current = true;
      }}
      onBlur={(event) => {
        if (event.relatedTarget instanceof Node) held.current = false;
      }}
      onClick={() => turn(1)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          cancel();
          return;
        }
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
      <span role="status" className="sr-only">
        {spoken}
      </span>
      <span aria-hidden className="absolute inset-[3px] [transform-style:preserve-3d]">
        <span className="absolute inset-y-0 left-0 w-1/2 overflow-hidden rounded-l-sm">
          {face(pages, moving && forward ? prev : idx, false)}
        </span>
        <span className="absolute inset-y-0 right-0 w-1/2 overflow-hidden rounded-r-sm">
          {face(pages, moving && !forward ? prev : idx, true)}
        </span>
        <i className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-black/12" />
        {moving ? (
          <motion.span
            key={view.revision}
            initial={{ rotateY: 0 }}
            animate={{ rotateY: forward ? -180 : 180 }}
            transition={{ duration: 0.64, ease: [0.4, 0.02, 0.23, 1] }}
            onAnimationComplete={() => finish(view.revision)}
            className={
              "absolute inset-y-0 z-10 w-1/2 motion-reduce:hidden [transform-style:preserve-3d] " +
              (forward ? "right-0 origin-left" : "left-0 origin-right")
            }
          >
            <span className="absolute inset-0 overflow-hidden rounded-sm backface-hidden">
              {face(pages, prev, forward)}
            </span>
            <span className="absolute inset-0 rotate-y-180 overflow-hidden rounded-sm backface-hidden">
              {face(pages, idx, !forward)}
            </span>
          </motion.span>
        ) : null}
      </span>
    </button>
  );
}
