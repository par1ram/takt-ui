"use client";

import { useState } from "react";
import {
  motion,
  useReducedMotion,
  useMotionValue,
  useSpring,
} from "motion/react";
import { Ticket } from "lucide-react";
import { cn } from "@/lib/utils";
import { orbitCover } from "@/lib/takt-art-orbit";

export function ParallaxTicket({
  className,
  title = "Motion Night",
  date = "18 NOV",
  cover = orbitCover,
  back,
  onBackChange,
}: {
  className?: string;
  title?: string;
  date?: string;
  cover?: string;
  back?: boolean;
  onBackChange?: (back: boolean) => void;
}) {
  const [internal, setInternal] = useState(false);
  const ticketKey = title + "\0" + date + "\0" + cover;
  const [seenTicket, setSeenTicket] = useState(ticketKey);
  const ticketChanged = seenTicket !== ticketKey;
  if (ticketChanged) {
    setSeenTicket(ticketKey);
    setInternal(false);
  }
  const flipped = ticketChanged && back === undefined ? false : (back ?? internal);
  const reduced = useReducedMotion() !== false;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rx = useSpring(x);
  const ry = useSpring(y);
  function toggle() {
    const next = !flipped;
    if (back === undefined) setInternal(next);
    onBackChange?.(next);
  }
  return (
    <motion.button
      type="button"
      aria-pressed={flipped}
      onClick={toggle}
      className={cn(
        "relative w-56 overflow-hidden rounded-[16px] bg-[#222b27] text-sm text-white shadow-[0_8px_20px_-7px_#0007]",
        className,
      )}
      style={reduced ? undefined : { rotateX: rx, rotateY: ry, transformPerspective: 650 }}
      onPointerMove={(event) => {
        if (reduced) return;
        const rect = event.currentTarget.getBoundingClientRect();
        const tiltX = (0.5 - (event.clientY - rect.top) / rect.height) * 18;
        const tiltY = ((event.clientX - rect.left) / rect.width - 0.5) * 18;
        x.set(tiltX);
        y.set(tiltY);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <div className="relative flex h-28 flex-col justify-between p-3">
        {cover ? (
          <span className="pointer-events-none absolute inset-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- Portable React source accepts host-provided image URLs. */}
          <img loading="lazy" decoding="async"
              alt=""
              src={cover}
              className="size-full object-cover grayscale motion-safe:transition-transform motion-safe:duration-700 motion-reduce:transition-none"
              style={{
                transform: flipped
                  ? "translateY(8%) scale(1.2)"
                  : "translateY(-8%) scale(1.2)",
              }}
            />
          </span>
        ) : null}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,#121715c9,transparent_75%)]"
        />
        <span className="relative flex items-center justify-between">
          <span
            className={cn(
              "inline-flex motion-safe:transition-transform",
              flipped && "motion-safe:-rotate-[16deg]",
            )}
          >
            <Ticket size={17} />
          </span>
          <span className="rounded-full bg-black/45 px-2 py-0.5 font-mono text-[9px]">
            {flipped ? "ОБОРОТ" : "ADMIT ONE"}
          </span>
        </span>
        <span className="relative text-left text-2xl leading-none font-medium tracking-tighter">
          {flipped ? date : title}
        </span>
      </div>
      <div className="relative flex items-center justify-between border-t border-dashed border-white/35 px-3 py-3 font-mono text-xs">
        {flipped ? title : date}
        <i
          className="h-4 w-16"
          style={{
            background:
              "repeating-linear-gradient(90deg,currentColor 0 2px,transparent 2px 4px)",
          }}
        />
      </div>
    </motion.button>
  );
}
