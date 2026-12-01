// Ported from Kokonut UI (https://kokonutui.com/docs/buttons/bell-button).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Bell } from "lucide-react";
import { panel as surfacePanel } from "@/lib/takt-surface";
import { cn } from "@/lib/utils";

function isPromise(value: unknown): value is Promise<unknown> {
  if (typeof value !== "object" || value === null || !("then" in value)) return false;
  return typeof value.then === "function";
}

export function BellButton({
  className,
  value: valueProp,
  defaultValue = false,
  onChange,
}: {
  className?: string;
  value?: boolean;
  defaultValue?: boolean;
  onChange?: (on: boolean) => void | Promise<void>;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const [pending, setPending] = useState(false);
  const value = valueProp ?? internal;
  const reduced = useReducedMotion() === true;
  async function commit(next: boolean) {
    if (pending) return;
    let result: void | Promise<unknown>;
    try {
      result = onChange?.(next);
    } catch {
      return;
    }
    if (isPromise(result)) {
      setPending(true);
      try {
        await result;
      } catch {
        return;
      } finally {
        setPending(false);
      }
    }
    if (valueProp === undefined) setInternal(next);
  }
  return (
    <button
      type="button"
      aria-label="Оповещения"
      aria-pressed={value}
      aria-disabled={pending ? true : undefined}
      className={cn(
        surfacePanel + " relative grid size-14 place-items-center rounded-full",
        className,
      )}
      onClick={() => {
        void commit(!value);
      }}
    >
      <motion.span
        initial={false}
        animate={{ rotate: reduced || !value ? 0 : [0, -20, 16, -8, 0] }}
        transition={{ duration: reduced ? 0 : 0.45 }}
      >
        <Bell size={22} fill={value ? "currentColor" : "none"} />
      </motion.span>
      {value ? (
        <i
          aria-hidden
          className="pointer-events-none absolute inset-2 rounded-full border border-primary/60 opacity-0 motion-safe:animate-ping [animation-iteration-count:1] [animation-duration:700ms]"
        />
      ) : null}
      {value ? (
        <span
          aria-hidden
          className="absolute top-1 right-1 size-3 rounded-full border-2 border-card bg-primary"
        />
      ) : null}
    </button>
  );
}
