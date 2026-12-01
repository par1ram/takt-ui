"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel } from "@/lib/takt-surface";

const ordinal = (index: number) => String(index + 1).padStart(2, "0");

function stepCounter(current: number, total: number) {
  return "Шаг {current} из {total}"
    .replace("{current}", ordinal(current))
    .replace("{total}", String(total).padStart(2, "0"));
}

export function StepProgress({
  className,
  steps = ["Данные", "Оформление", "Проверка"],
  defaultValue = 0,
  value: valueProp,
  onChange,
}: {
  className?: string;
  steps?: string[];
  defaultValue?: number;
  value?: number;
  onChange?: (index: number) => void;
}) {
  const stepsKey = steps.join("\0");
  const [seen, setSeen] = useState(stepsKey);
  const [internal, setInternal] = useState(defaultValue);
  const stored = seen === stepsKey ? internal : defaultValue;
  if (seen !== stepsKey) {
    setSeen(stepsKey);
    setInternal(defaultValue);
  }
  const value = valueProp ?? stored;
  const requested = Number.isInteger(value) ? value : 0;
  const step = steps.length ? Math.max(0, Math.min(requested, steps.length - 1)) : 0;
  const [tracked, setTracked] = useState(step);
  const [trackedDirection, setTrackedDirection] = useState(1);
  let direction = trackedDirection;
  if (tracked !== step) {
    direction = step >= tracked ? 1 : -1;
    setTracked(step);
    setTrackedDirection(direction);
  }
  const viewport = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const base = useId().replace(/:/g, "");
  const last = steps.length > 0 && step === steps.length - 1;

  useLayoutEffect(() => {
    if (!steps.length && held.current) rootRef.current?.focus();
  }, [steps.length]);

  useEffect(() => {
    const rail = viewport.current;
    if (!rail || rail.scrollWidth <= rail.clientWidth) return;
    const center = (step + 0.5) * rail.scrollWidth / steps.length;
    rail.scrollTo({
      left: center - rail.clientWidth / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [step, steps.length]);

  function select(index: number) {
    if (valueProp === undefined) setInternal(index);
    onChange?.(index);
  }

  return (
    <div
      ref={rootRef}
      onFocus={() => {
        held.current = true;
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && !event.currentTarget.contains(next)) held.current = false;
      }}
      tabIndex={steps.length ? undefined : 0}
      role={steps.length ? undefined : "status"}
      className={
        steps.length
          ? cn(panel, "w-full max-w-72 min-w-0 overflow-hidden rounded-[1.35rem] p-0", className)
          : cn(panel, "px-5 py-4 text-sm text-muted-foreground", className)
      }
    >
      {steps.length === 0 ? "Шагов нет" : (
        <>
          <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4">
            <div className="min-w-0" role="status" aria-atomic="true">
              <div className="flex items-baseline gap-2 font-mono text-[10px] leading-4 font-medium tracking-widest text-muted-foreground uppercase">
                <span className="sr-only">{stepCounter(step, steps.length)}</span>
                <span aria-hidden="true" className="flex items-baseline gap-2">
                  <span>Шаг</span>
                  <span className="tabular-nums">
                    <span className="text-card-foreground">{ordinal(step)}</span>
                    <span className="px-1">/</span>
                    <span>{String(steps.length).padStart(2, "0")}</span>
                  </span>
                </span>
              </div>
              <div className="mt-1 overflow-hidden">
                <span
                  key={step}
                  className={cn(
                    "block text-[clamp(1.35rem,5vw,1.65rem)] leading-tight font-semibold tracking-[-0.045em] wrap-anywhere motion-safe:transition-[translate,opacity] motion-safe:duration-300 motion-safe:ease-out motion-safe:starting:opacity-0",
                    direction > 0 ? "motion-safe:starting:translate-y-2" : "motion-safe:starting:-translate-y-2",
                  )}
                >
                  {steps[step]}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => select(last ? 0 : step + 1)}
              className="group inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-foreground/15 bg-card px-3 text-xs font-medium text-card-foreground outline-offset-2 hover:bg-muted motion-safe:transition-[background-color,transform] motion-safe:active:scale-95"
            >
              <span>{last ? "Сначала" : "Далее"}</span>
              {last ? (
                <RotateCcw size={16} aria-hidden="true" />
              ) : (
                <ArrowRight
                  size={16}
                  aria-hidden="true"
                  className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                />
              )}
            </button>
          </div>

          <div
            ref={viewport}
            role="group"
            aria-label="Перейти к шагу"
            className="overflow-x-auto border-t border-foreground/10 bg-muted/50 [scrollbar-width:thin]"
          >
            <div className="relative flex" style={{ minWidth: steps.length * 44 }}>
              {steps.map((label, index) => (
                <button
                  key={label + "\0" + index}
                  id={base + "-step-" + index}
                  type="button"
                  aria-label={ordinal(index) + " " + label}
                  aria-current={index === step ? "step" : undefined}
                  title={label}
                  onClick={() => select(index)}
                  onKeyDown={(event) => {
                    const next = (
                      {
                        ArrowRight: Math.min(steps.length - 1, index + 1),
                        ArrowLeft: Math.max(0, index - 1),
                        Home: 0,
                        End: steps.length - 1,
                      } as Record<string, number>
                    )[event.key];
                    if (next === undefined) return;
                    event.preventDefault();
                    select(next);
                    document.getElementById(base + "-step-" + next)?.focus();
                  }}
                  className="group relative flex h-[3.75rem] min-w-0 flex-1 cursor-pointer flex-col items-center pt-2 text-muted-foreground outline-offset-[-4px] hover:text-foreground"
                >
                  <span aria-hidden="true" className="flex h-6 items-center gap-0.5 font-mono text-[11px] font-medium tabular-nums">
                    {index < step ? <Check size={11} strokeWidth={2.4} /> : null}
                    {ordinal(index)}
                  </span>
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-2 h-[5px] bg-repeat-x text-foreground/25 [background-image:linear-gradient(90deg,transparent_calc(50%-0.5px),currentColor_calc(50%-0.5px),currentColor_calc(50%+0.5px),transparent_calc(50%+0.5px))] [background-size:12.5%_100%]" />
                  <span aria-hidden="true" className="absolute bottom-2 h-2.5 w-px bg-foreground/40" />
                </button>
              ))}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 flex flex-col items-center pt-2 motion-safe:transition-transform motion-safe:duration-[440ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]"
                style={{ width: `${100 / steps.length}%`, transform: `translateX(${step * 100}%)` }}
              >
                <span className="grid h-6 min-w-9 place-items-center rounded-lg bg-primary px-1.5 font-mono text-xs font-semibold text-primary-foreground tabular-nums shadow-sm">
                  {ordinal(step)}
                </span>
                <span className="h-[3px] w-1.5 bg-primary [clip-path:polygon(0_0,100%_0,50%_100%)]" />
                <span className="absolute bottom-2 h-3 w-0.5 rounded-full bg-primary" />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
