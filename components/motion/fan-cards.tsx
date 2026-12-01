"use client";
import { useRef, useState, type PointerEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

function cardKeys(cards: string[]) {
  const seen = new Map<string, number>();
  return cards.map((label) => {
    const count = seen.get(label) ?? 0;
    seen.set(label, count + 1);
    return count === 0 ? label : label + "\0" + count;
  });
}

export function FanCards({
  className,
  cards = ["♣", "♢", "♤"],
  open: openProp,
  defaultOpen = false,
  raised: raisedProp,
  onOpenChange,
  onRaisedChange,
}: {
  className?: string;
  cards?: string[];
  open?: boolean;
  defaultOpen?: boolean;
  raised?: number | null;
  onOpenChange?: (open: boolean) => void;
  onRaisedChange?: (index: number | null) => void;
}) {
  const cardKey = cards.join("\0");
  const keys = cardKeys(cards);
  const [trackedCards, setTrackedCards] = useState(cardKey);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const [internalRaised, setInternalRaised] = useState<number | null>(null);
  if (cardKey !== trackedCards) {
    setTrackedCards(cardKey);
    if (raisedProp === undefined) setInternalRaised(null);
  }
  const open = openProp ?? internalOpen;
  const storedRaised = raisedProp ?? internalRaised;
  const active =
    !open ||
    storedRaised === null ||
    cards.length === 0 ||
    !Number.isFinite(storedRaised)
      ? null
      : Math.min(cards.length - 1, Math.max(0, Math.trunc(storedRaised)));
  const dragged = useRef(false);
  const reduced = useReducedMotion();
  function setOpen(next: boolean) {
    if (openProp === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  }
  function raise(next: number | null) {
    const resolved =
      next === null || cards.length === 0 || !Number.isFinite(next)
        ? null
        : Math.min(cards.length - 1, Math.max(0, Math.trunc(next)));
    if (resolved === storedRaised) return;
    if (raisedProp === undefined) setInternalRaised(resolved);
    onRaisedChange?.(resolved);
  }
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
    raise(index);
  }
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={() => {
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        setOpen(!open);
        raise(null);
      }}
      onPointerDown={(event) => {
        dragged.current = false;
        place(event);
      }}
      onPointerLeave={() => raise(null)}
      onPointerMove={(event) => {
        if (open && event.pointerType !== "mouse") dragged.current = true;
        place(event);
      }}
      onKeyDown={(event) => {
        if (!open || cards.length === 0) return;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          raise(active === null ? 0 : active + 1);
          return;
        }
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          raise(active === null ? cards.length - 1 : active - 1);
          return;
        }
        if (event.key === "Home") {
          event.preventDefault();
          raise(0);
          return;
        }
        if (event.key === "End") {
          event.preventDefault();
          raise(cards.length - 1);
        }
      }}
      className={cn(
        "relative h-[150px] w-56 select-none rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        className,
      )}
    >
      {cards.length === 0 ? (
        <span
          role="status"
          className="absolute inset-0 grid place-items-center text-sm text-muted-foreground"
        >
          Нет пунктов
        </span>
      ) : (
        cards.map((symbol, i) => {
          const distance = i - (cards.length - 1) / 2;
          return (
            <motion.span
              key={keys[i]}
              aria-current={open && active === i ? "true" : undefined}
              initial={false}
              animate={{
                rotate: distance * (open ? 24 : 5),
                x: distance * (open ? 28 : 5),
                y: open && active === i ? -10 : 0,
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
        })
      )}
    </button>
  );
}
