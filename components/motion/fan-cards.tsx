"use client";
import { useRef, useState, type PointerEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
export function FanCards({
  className,
  cards = ["♣", "♢", "♤"],
}: {
  className?: string;
  cards?: string[];
}) {
  const [open, setOpen] = useState(false);
  const [raised, setRaised] = useState<number | null>(null);
  const dragged = useRef(false);
  const reduced = useReducedMotion();
  function place(event: PointerEvent<HTMLButtonElement>) {
    if (!open || cards.length === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const index = Math.min(
      cards.length - 1,
      Math.max(
        0,
        Math.floor(((event.clientX - rect.left) / rect.width) * cards.length),
      ),
    );
    setRaised(index);
  }
  return (
    <div className={cn("relative h-[150px] w-56 select-none", className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-label="Веер карточек"
        onClick={() => {
          if (dragged.current) {
            dragged.current = false;
            return;
          }
          setOpen((current) => !current);
          setRaised(null);
        }}
        onPointerDown={(event) => {
          dragged.current = false;
          place(event);
        }}
        onPointerLeave={() => setRaised(null)}
        onPointerMove={(event) => {
          if (open && event.pointerType !== "mouse") dragged.current = true;
          place(event);
        }}
        onKeyDown={(event) => {
          if (!open || cards.length === 0) return;
          if (event.key === "ArrowRight" || event.key === "ArrowDown") {
            event.preventDefault();
            setRaised((current) =>
              Math.min(cards.length - 1, (current ?? -1) + 1),
            );
            return;
          }
          if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
            event.preventDefault();
            setRaised((current) =>
              Math.max(0, (current ?? cards.length) - 1),
            );
            return;
          }
          if (event.key === "Home") {
            event.preventDefault();
            setRaised(0);
            return;
          }
          if (event.key === "End") {
            event.preventDefault();
            setRaised(cards.length - 1);
          }
        }}
        className="absolute inset-0 z-10 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      />
      {cards.map((symbol, i) => {
        const distance = i - (cards.length - 1) / 2;
        return (
          <motion.span
            key={i}
            aria-current={open && raised === i ? "true" : undefined}
            initial={false}
            animate={{
              rotate: distance * (open ? 24 : 5),
              x: distance * (open ? 28 : 5),
              y: open && raised === i ? -10 : 0,
            }}
            transition={
              reduced
                ? { duration: 0 }
                : { type: "spring", stiffness: 135, damping: 23, mass: 1.08 }
            }
            className="pointer-events-none absolute left-[calc(50%-40px)] top-3 flex h-28 w-20 origin-[50%_95%] flex-col justify-between rounded-lg border border-black/15 bg-[#f4f2eb] p-2 text-[#29453c] shadow-[0_3px_8px_#0002]"
          >
            <span aria-hidden className="self-start font-mono text-[10px]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="self-center font-serif text-4xl">{symbol}</span>
            <span aria-hidden className="self-end font-mono text-[10px]">
              {String(i + 1).padStart(2, "0")}
            </span>
          </motion.span>
        );
      })}
    </div>
  );
}
