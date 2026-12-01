// Ported from Kokonut UI (https://kokonutui.com/docs/ai/ai-text-loading).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

export function ThinkingText({
  className,
  label = "Формирую ответ…",
  active,
  onActiveChange,
}: {
  className?: string;
  label?: string;
  active?: boolean;
  onActiveChange?: (active: boolean) => void;
}) {
  const [internal, setInternal] = useState(false);
  const on = active ?? internal;
  const caption = on ? label : "Начать обработку";
  return (
    <button
      type="button"
      className={cn(surfacePanel + " font-medium", className)}
      aria-pressed={on}
      aria-label={caption}
      onClick={() => {
        const next = !on;
        if (active === undefined) setInternal(next);
        onActiveChange?.(next);
      }}
    >
      {on
        ? Array.from(label).map((letter, index) => (
            <span
              key={index}
              aria-hidden
              className="motion-safe:animate-pulse"
              style={{
                animationDelay: index * 55 + "ms",
                animationDuration: "1.6s",
              }}
            >
              {letter}
            </span>
          ))
        : "Начать обработку"}
    </button>
  );
}
