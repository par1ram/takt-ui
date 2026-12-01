"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel, secondary } from "@/lib/takt-surface";

type Frame = { line: number; variables: Record<string, string | number> };

function clampLine(line: number, count: number) {
  if (count < 1) return 1;
  const rounded = Number.isFinite(line) ? Math.round(line) : 1;
  return Math.min(count, Math.max(1, rounded));
}
const lines = [
  "let total = 0",
  "for (const n of [2, 3]) {",
  "  total += n",
  "}",
  "return total",
];
const frames: Frame[] = [
  { line: 1, variables: { total: 0 } },
  { line: 2, variables: { total: 0, n: 2 } },
  { line: 3, variables: { total: 2, n: 2 } },
  { line: 2, variables: { total: 2, n: 3 } },
  { line: 3, variables: { total: 5, n: 3 } },
  { line: 5, variables: { total: 5 } },
];
export function ExecutionTrace({
  code = lines,
  steps = frames,
  step,
  className,
  onStep,
}: {
  code?: string[];
  steps?: Frame[];
  step?: number;
  className?: string;
  onStep?: (step: number) => void;
}) {
  const traceKey = steps
    .map((frame) => frame.line + ":" + JSON.stringify(frame.variables))
    .join("|");
  const [seen, setSeen] = useState(traceKey);
  const [position, setPosition] = useState(0);
  if (seen !== traceKey) {
    setSeen(traceKey);
    setPosition(0);
  }
  const index = steps.length
    ? Math.min(Math.max(0, step ?? position), steps.length - 1)
    : 0;
  const frame = steps[index];
  if (!frame) {
    return (
      <section className={cn(panel, "w-72 max-w-full text-sm text-muted-foreground", className)} role="status">
        Шагов нет
      </section>
    );
  }
  const line = clampLine(frame.line, code.length);
  function go(next: number) {
    if (!steps.length) return;
    const clamped = Math.min(steps.length - 1, Math.max(0, next));
    if (step === undefined) setPosition(clamped);
    onStep?.(clamped);
  }
  return (
    <section className={cn(panel, "grid w-72 max-w-full gap-3", className)}>
      <header className="flex items-center justify-between">
        <strong>Трассировка</strong>
        <output className="font-mono text-xs tabular-nums">
          {index + 1} / {steps.length}
        </output>
      </header>
      <div className="overflow-x-auto rounded-lg bg-muted py-2">
        <div className="relative min-w-max font-mono text-xs">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-6 border-s-2 border-primary bg-primary/10 motion-safe:transition-transform motion-safe:duration-200"
            style={{ transform: `translateY(${(line - 1) * 100}%)` }}
          />
          {code.map((source, i) => (
            <div
              key={i}
              aria-current={line === i + 1 ? "step" : undefined}
              className="relative flex h-6 items-center gap-3 px-2"
            >
              <span className="text-muted-foreground">{i + 1}</span>
              <code className="whitespace-pre">{source}</code>
            </div>
          ))}
        </div>
      </div>
      <dl aria-live="polite" className="flex flex-wrap gap-2 font-mono text-xs">
        {Object.entries(frame.variables).map(([name, value]) => (
          <div
            key={name}
            className="inline-flex items-center gap-2 rounded-md border px-2 py-1"
          >
            <dt className="text-muted-foreground">{name}</dt>
            <dd
              key={value}
              className="text-primary motion-safe:animate-in motion-safe:slide-in-from-bottom-1"
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex gap-2">
        <button
          type="button"
          aria-label="Назад"
          className={secondary}
          disabled={index === 0}
          onClick={() => go(index - 1)}
        >
          <ArrowLeft size={14} />
        </button>
        <button
          type="button"
          className={secondary}
          disabled={index === steps.length - 1}
          onClick={() => go(index + 1)}
        >
          Шаг вперёд
          <ArrowRight size={14} />
        </button>
      </div>
    </section>
  );
}
