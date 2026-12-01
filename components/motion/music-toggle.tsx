// Ported from SmoothUI (https://smoothui.dev/docs/components/music-toggle).
// Copyright (c) 2024 Eduardo Calvo. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { action as surfaceAction } from "@/lib/takt-surface";

const bars = [0.6, 1, 0.4, 0.8];

export function MusicToggle({
  className,
  defaultOn = false,
  pressed,
  onChange,
}: {
  className?: string;
  defaultOn?: boolean;
  pressed?: boolean;
  onChange?: (on: boolean) => void;
}) {
  const [internal, setInternal] = useState(defaultOn);
  const on = pressed ?? internal;
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(surfaceAction + " h-11", className)}
      onClick={() => {
        const next = !on;
        if (pressed === undefined) setInternal(next);
        onChange?.(next);
      }}
    >
      <span className="flex h-5 items-center gap-[3px]">
        {bars.map((level, index) => (
          <i
            key={index}
            aria-hidden
            className={
              "h-5 w-1 origin-bottom rounded bg-current motion-safe:transition-transform " +
              (on ? "motion-safe:animate-pulse" : "")
            }
            style={
              on
                ? {
                    transform: "scaleY(" + level + ")",
                    animationDelay: index * -110 + "ms",
                    animationDuration: 520 + index * 90 + "ms",
                  }
                : { transform: "scaleY(0.2)" }
            }
          />
        ))}
      </span>
      <span className="sr-only">Музыка</span>
      {on ? "Включена" : "Выключена"}
    </button>
  );
}
