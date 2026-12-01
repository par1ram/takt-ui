// Ported from Kokonut UI (https://kokonutui.com/docs/buttons/bell-button).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Bell } from "lucide-react";

export function BellButton({
  className,
  value,
  defaultValue = false,
  onChange,
}: {
  className?: string;
  value?: boolean;
  defaultValue?: boolean;
  onChange?: (on: boolean) => void;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const pressed = value ?? internal;
  const reduced = useReducedMotion();
  return (
    <button
      type="button"
      aria-label="Оповещения"
      aria-pressed={pressed}
      className={cn(
        surfacePanel + " relative grid size-14 place-items-center rounded-full",
        className,
      )}
      onClick={() => {
        const next = !pressed;
        if (value === undefined) setInternal(next);
        onChange?.(next);
      }}
    >
      <motion.span
        initial={false}
        animate={{
          rotate: reduced || !pressed ? 0 : [0, -20, 16, -8, 0],
        }}
        transition={{ duration: reduced ? 0 : 0.45 }}
      >
        <Bell size={22} fill={pressed ? "currentColor" : "none"} />
      </motion.span>
      {pressed ? (
        <i
          aria-hidden
          className="pointer-events-none absolute inset-2 rounded-full border border-primary/60 opacity-0 motion-safe:animate-ping [animation-iteration-count:1] [animation-duration:700ms]"
        />
      ) : null}
      {pressed ? (
        <span className="absolute top-1 right-1 size-3 rounded-full border-2 border-card bg-primary" />
      ) : null}
    </button>
  );
}
