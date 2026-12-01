"use client";
import { cn } from "@/lib/utils";
import { useLayoutEffect, useRef, useState } from "react";
import { orbitCover } from "@/lib/takt-art-orbit";
import { foldCover } from "@/lib/takt-art-fold";
import { glassCover } from "@/lib/takt-art-glass";

export type DeckCard = {
  title: string;
  color: string;
  ink: string;
  cover?: string;
};
type DeckMove = "keep" | "skip" | "back";
const posters: DeckCard[] = [
  { title: "Orbit", color: "#b0c2ba", ink: "#1f2824", cover: orbitCover },
  { title: "Fold", color: "#a6bdd4", ink: "#15263c", cover: foldCover },
  { title: "Glass", color: "#acd0c4", ink: "#15362c", cover: glassCover },
];

function positionOf(current: number, total: number) {
  return "{current} из {total}"
    .replace("{current}", String(current))
    .replace("{total}", String(total));
}

function prefersReducedMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function SwipeDeck({
  className,
  cards = posters,
  onSwipe,
  index: valueProp,
  onIndexChange,
}: {
  className?: string;
  cards?: DeckCard[];
  onSwipe?: (card: DeckCard, direction: "left" | "right") => void;
  index?: number;
  onIndexChange?: (index: number) => void;
}) {
  const cardsKey = cards.map((card) => card.title + "\0" + (card.cover ?? card.color)).join("\n");
  const [seen, setSeen] = useState(cardsKey);
  const [internal, setInternal] = useState(0);
  const stored = seen === cardsKey ? internal : 0;
  if (seen !== cardsKey) {
    setSeen(cardsKey);
    setInternal(0);
  }
  const value = valueProp ?? stored;
  const lead = useRef<HTMLSpanElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    lastX: number;
    time: number;
    speed: number;
    tilt: number;
    width: number;
    travelled: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const flight = useRef<Animation | null>(null);
  const flightToken = useRef(0);
  const held = useRef(false);
  const emptyRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!cards.length && held.current) emptyRef.current?.focus();
  }, [cards.length]);
  if (!cards.length) {
    return (
      <div
        ref={emptyRef}
        onFocus={() => {
          held.current = true;
        }}
        onBlur={(event) => {
          const next = event.relatedTarget;
          if (next instanceof Node && !event.currentTarget.contains(next)) held.current = false;
        }}
        tabIndex={0}
        className={cn("text-sm text-muted-foreground", className)}
        role="status"
      >
        Колода пуста
      </div>
    );
  }
  const span = cards.length;
  const front = (((value % span) + span) % span);
  function moveTo(next: number) {
    const wrapped = ((next % span) + span) % span;
    if (valueProp === undefined) setInternal(wrapped);
    onIndexChange?.(wrapped);
  }
  function commit(move: DeckMove, card: DeckCard) {
    const node = lead.current;
    node?.style.removeProperty("--keep");
    node?.style.removeProperty("--skip");
    switch (move) {
      case "keep":
        onSwipe?.(card, "right");
        moveTo(front + 1);
        return;
      case "skip":
        onSwipe?.(card, "left");
        moveTo(front + 1);
        return;
      case "back":
        moveTo(front - 1);
        return;
      default: {
        const unreachable: never = move;
        throw new Error(String(unreachable));
      }
    }
  }
  async function play(move: DeckMove) {
    if (cards.length < 2) return;
    const token = ++flightToken.current;
    flight.current?.cancel();
    const card = cards[front];
    const node = lead.current;
    if (node && !prefersReducedMotion() && move !== "back") {
      const sign = move === "keep" ? 1 : -1;
      const exit = node.animate(
        [
          { transform: getComputedStyle(node).transform, opacity: 1 },
          {
            transform:
              "translateX(" + sign * 68 + "px) rotate(" + sign * 18 + "deg) scale(.95)",
            opacity: 0,
          },
        ],
        { duration: 240, easing: "cubic-bezier(.4,0,.8,.4)" },
      );
      flight.current = exit;
      try {
        await exit.finished;
      } catch {
        return;
      }
    }
    if (token !== flightToken.current) return;
    commit(move, card);
  }
  function releaseCard() {
    drag.current = null;
    if (!lead.current) return;
    lead.current.style.removeProperty("transition");
    lead.current.style.removeProperty("--keep");
    lead.current.style.removeProperty("--skip");
    lead.current.style.transform = "rotate(5deg)";
  }
  function interrupt() {
    flightToken.current += 1;
    flight.current?.cancel();
    flight.current = null;
  }
  const visibleIndex = String(front + 1).padStart(2, "0");
  return (
    <div
      onFocus={() => {
        held.current = true;
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && !event.currentTarget.contains(next)) held.current = false;
      }}
      className={cn("grid justify-items-center gap-3", className)}
    >
      <div className="relative h-[154px] w-[134px]">
        <button
          type="button"
          aria-label={
            cards[front].title +
            " " +
            visibleIndex +
            " — показать следующую карточку, " +
            positionOf(front + 1, cards.length)
          }
          className="absolute inset-0 z-10 touch-pan-y cursor-grab rounded-xl outline-offset-8 select-none active:cursor-grabbing"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0 || cards.length < 2) return;
            interrupt();
            const rect = e.currentTarget.getBoundingClientRect();
            drag.current = {
              id: e.pointerId,
              x: e.clientX,
              y: e.clientY,
              lastX: e.clientX,
              time: e.timeStamp,
              speed: 0,
              tilt: e.clientY - rect.top < rect.height / 2 ? 1 : -1,
              width: rect.width,
              travelled: false,
            };
            suppressClick.current = false;
            if (lead.current) lead.current.style.transition = "none";
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const grip = drag.current;
            if (!grip || grip.id !== e.pointerId || !lead.current) return;
            const dx = e.clientX - grip.x,
              dy = e.clientY - grip.y;
            const elapsed = e.timeStamp - grip.time;
            if (elapsed > 0)
              grip.speed =
                0.5 * grip.speed + (0.5 * (e.clientX - grip.lastX) * 1000) / elapsed;
            grip.time = e.timeStamp;
            grip.lastX = e.clientX;
            if (Math.abs(dx) > 5 || Math.abs(dy) > 5) grip.travelled = true;
            lead.current.style.setProperty("--skip", String(Math.min(1, Math.max(0, -dx / 55))));
            lead.current.style.setProperty("--keep", String(Math.min(1, Math.max(0, dx / 55))));
            if (!prefersReducedMotion())
              lead.current.style.transform =
                "translate(" + dx + "px," + dy * 0.35 + "px) rotate(" + (5 + dx * 0.065 * grip.tilt) + "deg)";
          }}
          onPointerCancel={() => {
            suppressClick.current = true;
            releaseCard();
          }}
          onLostPointerCapture={() => {
            if (drag.current) releaseCard();
          }}
          onPointerUp={(e) => {
            const grip = drag.current;
            if (!grip || grip.id !== e.pointerId) return;
            const dx = e.clientX - grip.x;
            const flick =
              e.timeStamp - grip.time < 80 &&
              Math.abs(grip.speed) > 700 &&
              Math.sign(grip.speed) === Math.sign(dx);
            suppressClick.current = grip.travelled || Math.abs(dx) > 5;
            if (Math.abs(dx) > (grip.width * 110) / 256 || (Math.abs(dx) > 5 && flick)) {
              drag.current = null;
              if (lead.current) lead.current.style.removeProperty("transition");
              void play(dx > 0 ? "keep" : "skip");
            } else releaseCard();
          }}
          onClick={() => {
            if (suppressClick.current) {
              suppressClick.current = false;
              return;
            }
            void play("skip");
          }}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            void play(e.key === "ArrowRight" ? "keep" : "skip");
          }}
        />
        {Array.from({ length: Math.min(3, cards.length) }, (_, depth) => {
          const pos = (front + depth) % cards.length;
          const card = cards[pos];
          return (
            <span
              key={pos}
              ref={depth === 0 ? lead : undefined}
              aria-hidden
              className="absolute inset-0 overflow-hidden rounded-[12px] border border-black/10 text-left shadow-[0_3px_4px_#0002,0_14px_17px_-10px_#0005] motion-safe:transition-[transform] duration-300 ease-out"
              style={{
                zIndex: 3 - depth,
                backgroundColor: card.color,
                color: card.ink,
                transform:
                  depth === 0
                    ? "rotate(5deg)"
                    : "translate(" + -depth * 10 + "px," + -depth * 2 + "px) rotate(" + (5 - depth * 12) + "deg)",
              }}
            >
              <span
                className="absolute inset-0 bg-cover bg-center grayscale"
                style={{
                  backgroundImage: card.cover
                    ? 'url("' + card.cover + '")'
                    : "repeating-radial-gradient(ellipse at 75% 15%,transparent 0 5px,currentColor 6px 8px)",
                }}
              />
              {depth === 0 ? (
                <>
                  <span
                    className="absolute top-3 right-2 -rotate-6 rounded border border-white/70 bg-black/50 px-1.5 font-mono text-[9px] text-white"
                    style={{ opacity: "var(--keep,0)" }}
                  >
                    ОСТАВИТЬ
                  </span>
                  <span
                    className="absolute top-3 left-2 rotate-6 rounded border border-white/70 bg-black/50 px-1.5 font-mono text-[9px] text-white"
                    style={{ opacity: "var(--skip,0)" }}
                  >
                    ДАЛЬШЕ
                  </span>
                </>
              ) : null}
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-linear-to-t from-black/80 to-transparent px-3 pt-7 pb-2 text-white">
                <span className="font-serif text-[29px] leading-none tracking-[-.055em]">
                  {card.title}
                </span>
                <span className="font-mono text-[8px]">
                  {String(pos + 1).padStart(2, "0")}
                </span>
              </span>
            </span>
          );
        })}
      </div>
      <span className="flex max-w-full flex-wrap items-center justify-center gap-1.5" aria-hidden>
        {cards.map((_, i) => (
          <i
            key={i}
            className={
              "h-1 w-1 origin-center rounded-full motion-safe:transition-transform motion-reduce:transition-none " +
              (i === front ? "bg-primary" : "bg-foreground/25")
            }
            style={{ transform: i === front ? "scaleX(4)" : "scaleX(1)" }}
          />
        ))}
      </span>
      <button
        type="button"
        className="min-h-8 rounded-full border border-foreground/10 px-3 text-xs font-medium disabled:opacity-40"
        disabled={cards.length < 2}
        onClick={() => void play("back")}
      >
        Назад
      </button>
      <span className="sr-only" aria-live="polite">
        {positionOf(front + 1, cards.length)} {cards[front].title}
      </span>
    </div>
  );
}
