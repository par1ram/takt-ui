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
}: {
  className?: string;
  title?: string;
  date?: string;
  cover?: string;
}) {
  const [back, setBack] = useState(false);
  const reduced = useReducedMotion() === true;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rx = useSpring(x);
  const ry = useSpring(y);
  return (
    <motion.button
      type="button"
      aria-description={title + " — оборот билета"}
      aria-pressed={back}
      onClick={() => setBack((current) => !current)}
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
          <img
            alt=""
            src={cover}
            className="pointer-events-none absolute inset-0 size-full object-cover grayscale motion-safe:transition-[object-position] motion-safe:duration-700"
            style={{ objectPosition: back ? "center 90%" : "center 35%" }}
          />
        ) : null}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,#121715c9,transparent_75%)]"
        />
        <span className="relative flex items-center justify-between">
          <span
            className={cn(
              "inline-flex motion-safe:transition-transform",
              back && "motion-safe:-rotate-[16deg]",
            )}
          >
            <Ticket size={17} />
          </span>
          <span className="rounded-full bg-black/45 px-2 py-0.5 font-mono text-[9px]">
            {back ? "ОБОРОТ" : "ADMIT ONE"}
          </span>
        </span>
        <span className="relative text-left text-2xl leading-none font-medium tracking-tighter">
          {back ? date : title}
        </span>
      </div>
      <div className="relative flex items-center justify-between border-t border-dashed border-white/35 px-3 py-3 font-mono text-xs">
        {back ? title : date}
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
