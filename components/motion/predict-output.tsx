"use client";

import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useActionFocus } from "@/lib/takt-focus";
import { action, panel, secondary } from "@/lib/takt-surface";

export function PredictOutput({
  code = 'console.log("UI-42".slice(3).length)',
  options = ["2", "3", "5"],
  answer = "2",
  explanation = "После slice(3) остаётся строка «42» длиной 2.",
  value,
  onChange,
  onAnswer,
  className,
}: {
  code?: string;
  options?: string[];
  answer?: string;
  explanation?: string;
  value?: string;
  onChange?: (guess: string | undefined) => void;
  onAnswer?: (guess: string) => void;
  className?: string;
}) {
  const [internal, setInternal] = useState<string | undefined>(undefined);
  const [revealed, setRevealed] = useState(false);
  const optionsKey = JSON.stringify(options);
  const [source, setSource] = useState({ answer, optionsKey });
  const { root, focusAfterRender } = useActionFocus<HTMLElement>();
  const sourceChanged = source.answer !== answer || source.optionsKey !== optionsKey;
  if (sourceChanged) {
    setSource({ answer, optionsKey });
    setInternal(undefined);
    setRevealed(false);
  }
  const guess = sourceChanged && value === undefined ? undefined : (value ?? internal);
  const revealedNow = sourceChanged ? false : revealed;
  const correct = guess === answer;
  const known = guess !== undefined && options.includes(guess);
  function select(option: string) {
    if (revealedNow) return;
    if (value === undefined) setInternal(option);
    onChange?.(option);
  }
  function reset() {
    if (value === undefined) setInternal(undefined);
    setRevealed(false);
    onChange?.(undefined);
  }
  return (
    <section ref={root} className={cn(panel, "grid w-72 max-w-full gap-3", className)}>
      <strong>Что выведет код?</strong>
      <pre tabIndex={0} className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">
        <code>{code}</code>
      </pre>
      {options.length === 0 ? (
        <p
          tabIndex={0}
          role="status"
          className="rounded text-xs text-muted-foreground outline-offset-2 focus-visible:outline-2"
        >
          Вариантов нет
        </p>
      ) : (
        <div className="flex flex-wrap gap-1">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={guess === option}
              disabled={revealedNow}
              className="min-h-9 rounded-lg border px-3 font-mono text-xs aria-pressed:border-primary aria-pressed:bg-primary/10 motion-safe:transition-colors motion-reduce:transition-none"
              onClick={() => select(option)}
            >
              {option}
            </button>
          ))}
        </div>
      )}
      {options.length === 0 ? null : revealedNow ? (
        <div className="grid gap-2 motion-safe:animate-in motion-safe:slide-in-from-bottom-1 motion-reduce:animate-none">
          <output
            tabIndex={-1}
            data-result
            className="grid gap-1 rounded-md outline-offset-2 focus:outline-2"
          >
            <strong className="flex items-center gap-2 text-sm">
              {correct ? <Check size={15} aria-hidden /> : <X size={15} aria-hidden />}
              {correct ? "Верно" : "Ошибка"}
              {correct ? null : <span>Вывод программы</span>}
              <code>{answer}</code>
            </strong>
            <span className="text-xs text-muted-foreground">{explanation}</span>
          </output>
          <button type="button" className={secondary} onClick={reset}>
            <RotateCcw size={13} aria-hidden />
            Ещё раз
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={!known}
          className={action}
          onClick={() => {
            if (!known || guess === undefined) return;
            setRevealed(true);
            onAnswer?.(guess);
            focusAfterRender("[data-result]");
          }}
        >
          Сверить прогноз
        </button>
      )}
    </section>
  );
}
