"use client";
import { cn } from "@/lib/utils";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Bell, BellOff } from "lucide-react";

export function SpringSwitch({
  className,
  label = "Уведомления",
  defaultChecked = true,
  checked: valueProp,
  disabled = false,
  onCheckedChange,
}: {
  className?: string;
  label?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (value: boolean) => void;
}) {
  const [internal, setInternal] = useState(defaultChecked);
  const value = valueProp ?? internal;
  const reduced = useReducedMotion();
  const Icon = value ? Bell : BellOff;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      disabled={disabled}
      onClick={() => {
        if (disabled) return;
        if (valueProp === undefined) setInternal((current) => !current);
        onCheckedChange?.(!value);
      }}
      className={cn(
        "inline-flex cursor-pointer items-center gap-3 rounded-[20px] border border-foreground/10 bg-card p-3 pr-4 text-sm font-medium text-card-foreground shadow-[0_8px_18px_-10px_#0005] disabled:cursor-default disabled:opacity-50",
        className,
      )}
    >
      <span className="grid size-9 place-items-center rounded-xl bg-muted">
        <Icon aria-hidden size={17} strokeWidth={1.7} />
      </span>
      {label}
      <span
        aria-hidden
        className={
          "relative inline-flex h-6 w-10 rounded-full p-[3px] " +
          (value ? "bg-primary" : "bg-muted-foreground/50")
        }
      >
        <motion.span
          initial={false}
          animate={{ x: value ? 16 : 0 }}
          transition={
            reduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 260, damping: 25 }
          }
          className="grid size-[18px] place-items-center rounded-full bg-primary-foreground shadow-[0_1px_3px_#0004]"
        >
          <i
            className={
              "h-1.5 w-1.5 rounded-full " +
              (value ? "bg-primary" : "border border-neutral-500")
            }
            style={{ transform: value ? "scaleX(0.67)" : "scaleX(1)" }}
          />
        </motion.span>
      </span>
    </button>
  );
}
