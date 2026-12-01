// Ported from Kokonut UI (https://kokonutui.com/docs/ai/ai-text-loading).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

const defaultLabel = "Формирую ответ…";
const defaultIdle = "Начать обработку";

function readable(text: string, fallback: string) {
  const trimmed = text.trim();
  return trimmed ? text : fallback;
}

export function ThinkingText({
  className,
  label = defaultLabel,
  idle = defaultIdle,
  active: activeProp,
  defaultActive = false,
  onActiveChange,
}: {
  className?: string;
  label?: string;
  idle?: string;
  active?: boolean;
  defaultActive?: boolean;
  onActiveChange?: (active: boolean) => void;
}) {
  const [internal, setInternal] = useState(defaultActive);
  const active = activeProp ?? internal;
  const caption = readable(label, defaultLabel);
  const idleText = readable(idle, defaultIdle);
  return (
    <button
      type="button"
      className={cn(surfacePanel + " font-medium", className)}
      aria-pressed={active}
      onClick={() => {
        const next = !active;
        if (activeProp === undefined) setInternal(next);
        onActiveChange?.(next);
      }}
    >
      <span aria-live="polite">
        {active ? (
          <>
            <span className="sr-only">{caption}</span>
            <span aria-hidden>
              {Array.from(caption).map((letter, index) => (
                <span
                  key={index}
                  className="motion-safe:animate-pulse"
                  style={{
                    animationDelay: index * 55 + "ms",
                    animationDuration: "1.6s",
                  }}
                >
                  {letter}
                </span>
              ))}
            </span>
          </>
        ) : (
          idleText
        )}
      </span>
    </button>
  );
}
