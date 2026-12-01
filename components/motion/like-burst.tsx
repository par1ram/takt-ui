"use client";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Heart } from "lucide-react";

function shownCount(likes: number, active: boolean, included: boolean) {
  const total = likes + Number(active) - Number(included);
  if (typeof likes !== "number" || !Number.isFinite(likes) || !Number.isFinite(total))
    return "не число";
  return String(Math.max(0, total));
}

export function LikeBurst({
  className,
  likes = 24,
  liked,
  defaultLiked = false,
  disabled = false,
  onChange,
}: {
  className?: string;
  likes?: number;
  liked?: boolean;
  defaultLiked?: boolean;
  disabled?: boolean;
  onChange?: (liked: boolean) => void;
}) {
  const [uncontrolled, setUncontrolled] = useState(defaultLiked);
  const [revision, setRevision] = useState(0);
  const active = liked ?? uncontrolled;
  // `likes` already includes this user when the owned flag is on.
  // Toggling only moves the total by the difference, so unliking cannot add a second copy.
  const included = liked ?? defaultLiked;
  const total = shownCount(likes, active, included);
  function toggle() {
    if (disabled) return;
    const next = !active;
    if (liked === undefined) setUncontrolled(next);
    setRevision((value) => value + 1);
    onChange?.(next);
  }
  return (
    <button
      type="button"
      aria-label={"Нравится, " + total}
      aria-pressed={active}
      disabled={disabled}
      onClick={toggle}
      className={cn(
        "inline-flex h-12 items-center gap-2.5 rounded-full border border-foreground/10 bg-card px-5 text-card-foreground shadow-[0_3px_8px_#0001,inset_0_1px_0_#ffffff33]",
        className,
      )}
    >
      <span key={revision} className="relative grid place-items-center">
        <span
          className={
            active
              ? "grid motion-safe:animate-in motion-safe:zoom-in-90"
              : "grid"
          }
        >
          <Heart
            size={23}
            strokeWidth={1.7}
            className={
              active
                ? "fill-[#d84777] text-rose-600"
                : "text-muted-foreground"
            }
          />
        </span>
        {active ? (
          Array.from({ length: 8 }, (_, i) => (
            <i
              key={i}
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{ transform: "rotate(" + i * 45 + "deg)" }}
            >
              <i className="absolute left-1/2 top-[-7px] h-1.5 w-[3px] rounded-full bg-[#cc5d88] motion-safe:animate-out motion-safe:fade-out motion-safe:slide-out-to-top-2 duration-500 [animation-fill-mode:forwards] motion-reduce:hidden" />
            </i>
          ))
        ) : null}
      </span>
      <output
        key={total}
        className={
          "font-medium tabular-nums motion-safe:animate-in " +
          (active
            ? "motion-safe:slide-in-from-bottom-2"
            : "motion-safe:slide-in-from-top-2")
        }
      >
        {total}
      </output>
    </button>
  );
}
