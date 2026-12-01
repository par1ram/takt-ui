"use client";

import { useState } from "react";
import { Check, X, MessageCircleQuestion } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel, secondary } from "@/lib/takt-surface";

export type ExerciseCase = {
  input: string;
  expected: boolean;
  actual: boolean;
};
const sample: ExerciseCase[] = [
  { input: "UI-7", expected: true, actual: true },
  { input: "UI-42", expected: true, actual: false },
  { input: "UI-X", expected: false, actual: false },
];

function verdict(value: boolean) {
  switch (value) {
    case true:
      return "да";
    case false:
      return "нет";
    default: {
      const unreachable: never = value;
      return unreachable;
    }
  }
}

export function TestResults({
  results = sample,
  value,
  onChange,
  onAsk,
  className,
}: {
  results?: ExerciseCase[];
  value?: number | null;
  onChange?: (index: number) => void;
  onAsk?: (result: ExerciseCase, trigger: HTMLButtonElement) => void;
  className?: string;
}) {
  const resultsKey = results
    .map((row) => row.input + ":" + row.expected + ":" + row.actual)
    .join("|");
  const [seen, setSeen] = useState(resultsKey);
  const [choice, setChoice] = useState<number | null>(null);
  if (seen !== resultsKey) {
    setSeen(resultsKey);
    setChoice(null);
  }
  const failed = results.findIndex((row) => row.actual !== row.expected);
  const selected = value !== undefined ? value : choice;
  const index =
    selected !== null && results[selected] ? selected : Math.max(0, failed);
  const row = results[index];
  return (
    <section className={cn(panel, "grid w-72 max-w-full gap-3", className)}>
      <header className="flex items-baseline justify-between gap-2">
        <strong>Проверки</strong>
        <output className="font-mono text-xs tabular-nums">
          {results.filter((r) => r.expected === r.actual).length} /{" "}
          {results.length}
        </output>
      </header>
      <div className="flex flex-wrap gap-1.5">
        {results.map((test, i) => {
          const ok = test.expected === test.actual;
          const Icon = ok ? Check : X;
          return (
            <button
              key={i}
              type="button"
              aria-pressed={i === index}
              aria-label={String(i + 1).padStart(2, "0") + " · " + test.input + (ok ? " · пройден" : " · ошибка")}
              onClick={() => {
                if (value === undefined) setChoice(i);
                onChange?.(i);
              }}
              className="flex min-h-9 items-center gap-1 rounded-md border px-2 font-mono text-xs aria-pressed:border-primary aria-pressed:bg-primary/10 motion-safe:transition-colors"
            >
              <Icon size={13} />
              {String(i + 1).padStart(2, "0")}
            </button>
          );
        })}
      </div>
      {row ? (
        <div
          key={index}
          className="grid gap-2 border-t pt-2 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1"
        >
          <code className="break-all">{JSON.stringify(row.input)}</code>
          <dl className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <dt className="text-muted-foreground">Ожидалось</dt>
              <dd className="font-mono">{verdict(row.expected)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Получено</dt>
              <dd className="font-mono">{verdict(row.actual)}</dd>
            </div>
          </dl>
          {onAsk && row.actual !== row.expected ? (
            <button
              type="button"
              className={secondary}
              onClick={(event) => onAsk(row, event.currentTarget)}
            >
              <MessageCircleQuestion size={14} />
              Разобрать тест
            </button>
          ) : null}
        </div>
      ) : (
        <p className="text-muted-foreground">Проверок пока нет</p>
      )}
    </section>
  );
}
