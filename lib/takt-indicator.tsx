"use client";

import { useLayoutEffect, useRef } from "react";

// The pill travels on the compositor. Width is one slot and is not animated.
export function ElasticIndicator({
  index,
  count,
  className = "bg-primary",
}: {
  index: number;
  count: number;
  className?: string;
}) {
  const pill = useRef<HTMLSpanElement>(null);
  const previous = useRef(index);
  const slot = count > 0 ? Math.min(count - 1, Math.max(0, index)) : 0;
  useLayoutEffect(() => {
    const node = pill.current;
    if (!node || !count) return;
    node.style.transitionDuration = slot >= previous.current ? "370ms" : "190ms";
    previous.current = slot;
  }, [slot, count]);
  return count > 0 ? (
    <span
      aria-hidden
      ref={pill}
      style={{ width: 100 / count + "%", transform: "translateX(" + slot * 100 + "%)" }}
      className={
        "pointer-events-none absolute inset-y-0 left-0 rounded-[inherit] ease-[cubic-bezier(.19,1,.32,1)] motion-safe:transition-transform motion-reduce:transition-none! motion-reduce:duration-0! " +
        className
      }
    />
  ) : null;
}
