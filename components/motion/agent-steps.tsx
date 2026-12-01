// Ported from Kokonut UI (https://kokonutui.com/docs/ai/ai-loading).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";

import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { panel, secondary } from "@/lib/takt-surface";
import { cn } from "@/lib/utils";

const defaultSteps = ["Проверка запроса", "Поиск материалов", "Сборка ответа"];

function clampStep(value: number, length: number): number {
  if (!Number.isFinite(value) || length < 1) return 0;
  return Math.min(length, Math.max(0, Math.trunc(value)));
}

function isPromise(value: unknown): value is Promise<unknown> {
  if (typeof value !== "object" || value === null || !("then" in value)) return false;
  return typeof value.then === "function";
}

export function AgentSteps({
  className,
  steps = defaultSteps,
  step: valueProp,
  defaultStep = 0,
  onStep,
}: {
  className?: string;
  steps?: string[];
  step?: number;
  defaultStep?: number;
  onStep?: (step: number) => void | Promise<void>;
}) {
  const stepsKey = steps.join("\0");
  const [scope, setScope] = useState(stepsKey);
  const [internal, setInternal] = useState(() => clampStep(defaultStep, steps.length));
  const [pending, setPending] = useState(false);
  const switching = scope !== stepsKey;
  const stored = switching ? clampStep(defaultStep, steps.length) : internal;
  if (switching) {
    setScope(stepsKey);
    setInternal(stored);
  }
  const value = valueProp ?? stored;
  const current = clampStep(value, steps.length);
  const done = steps.length === 0 || current === steps.length;
  async function advance() {
    if (pending || steps.length === 0) return;
    const next = done ? 0 : current + 1;
    let result: void | Promise<unknown>;
    try {
      result = onStep?.(next);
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
    <section className={cn(panel, "w-64 max-w-full", className)}>
      {steps.length > 0 ? (
        <ol className="max-h-40 overflow-y-auto">
          {steps.map((name, i) => (
            <li
              key={name + "\0" + i}
              aria-current={i === current ? "step" : undefined}
              className="relative grid min-h-9 grid-cols-[20px_minmax(0,1fr)] items-center gap-x-3"
            >
              {i > 0 ? (
                <span
                  aria-hidden
                  className="absolute left-[9px] top-0 bottom-1/2 w-0.5 bg-border"
                >
                  <i
                    className={cn(
                      "block h-full origin-top bg-primary/70 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out",
                      i <= current
                        ? "scale-y-100 motion-safe:delay-100"
                        : "scale-y-0",
                    )}
                  />
                </span>
              ) : null}
              {i < steps.length - 1 ? (
                <span
                  aria-hidden
                  className="absolute left-[9px] top-1/2 bottom-0 w-0.5 bg-border"
                >
                  <i
                    className={cn(
                      "block h-full origin-top bg-primary/70 motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-in",
                      i < current ? "scale-y-100" : "scale-y-0",
                    )}
                  />
                </span>
              ) : null}
              <span
                aria-hidden
                className="relative grid size-5 place-items-center rounded-full bg-card"
              >
                <span
                  className={cn(
                    "absolute inset-0.5 rounded-full border motion-safe:transition-colors motion-safe:duration-200",
                    i === current ? "border-primary/30" : "border-foreground/25",
                  )}
                />
                <i
                  className={cn(
                    "absolute size-1.5 rounded-full bg-primary motion-safe:transition-transform motion-safe:duration-300",
                    i === current ? "scale-100" : "scale-0",
                  )}
                />
                <span
                  className={cn(
                    "absolute inset-0.5 rounded-full bg-primary motion-safe:transition-transform motion-safe:duration-200",
                    i < current ? "scale-100" : "scale-0",
                  )}
                />
                <span
                  aria-hidden
                  className={cn(
                    "relative grid size-3 place-items-center text-primary-foreground",
                    i < current ? "scale-100" : "scale-0",
                  )}
                >
                  <svg viewBox="0 0 16 16" fill="none" className="size-3">
                    <path
                      d="m3 8 3 3 7-7"
                      pathLength="1"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray="1 1"
                      strokeDashoffset={i < current ? 0 : 1}
                      className={cn(
                        "motion-safe:transition-[stroke-dashoffset] motion-safe:duration-200",
                        i < current ? "motion-safe:delay-75" : "invisible",
                      )}
                    />
                  </svg>
                </span>
              </span>
              <span
                className={cn(
                  "min-w-0 py-1.5 text-[13px] leading-5 motion-safe:transition-colors motion-safe:duration-300",
                  i === current
                    ? "font-semibold"
                    : i > current
                      ? "text-muted-foreground"
                      : "text-card-foreground",
                )}
              >
                {name}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      <div
        className={
          "flex items-center justify-between" +
          (steps.length > 0 ? " mt-2 border-t pt-2" : "")
        }
      >
        <output className="pl-1 font-mono text-[11px] text-muted-foreground tabular-nums">
          <span className="inline-flex overflow-hidden align-bottom">
            <span
              key={current}
              className="motion-safe:animate-in motion-safe:slide-in-from-bottom-2 motion-safe:fade-in motion-safe:duration-200"
            >
              {current}
            </span>
          </span>{" "}
          / {steps.length}
        </output>
        <button
          type="button"
          className={cn(secondary, "gap-1.5 px-3 text-xs")}
          onClick={() => {
            void advance();
          }}
        >
          {done ? "Заново" : "Следующий этап"}
          {done ? <RotateCcw size={12} /> : <ArrowRight size={12} />}
        </button>
      </div>
    </section>
  );
}
