"use client";

import { useEffect, useState } from "react";
import { Play, Square, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import { secondary } from "@/lib/takt-surface";

export type RunState = {
  phase: "idle" | "compile" | "run" | "done" | "error" | "stopped";
  output?: string;
  duration?: number;
};

function phaseLabel(phase: RunState["phase"]): string {
  switch (phase) {
    case "idle":
      return "Готов к запуску";
    case "compile":
      return "Компиляция";
    case "run":
      return "Выполнение";
    case "done":
      return "Завершено";
    case "error":
      return "Ошибка";
    case "stopped":
      return "Остановлено";
    default: {
      const unreachable: never = phase;
      return unreachable;
    }
  }
}

export function RunConsole({
  state,
  onStop,
  onErrorLocation,
  className,
}: {
  state?: RunState;
  onStop?: () => void;
  onErrorLocation?: () => void;
  className?: string;
}) {
  const [demo, setDemo] = useState<RunState>({ phase: "idle" });
  const current = state ?? demo;
  const busy = current.phase === "compile" || current.phase === "run";
  const showStop = busy && (onStop !== undefined || state === undefined);
  const showRun = !busy && state === undefined;
  useEffect(() => {
    if (state || (demo.phase !== "compile" && demo.phase !== "run")) return;
    const started = performance.now();
    const timer = setTimeout(
      () =>
        setDemo((currentDemo) =>
          currentDemo.phase === "compile"
            ? { phase: "run" }
            : currentDemo.phase === "run"
              ? {
                  phase: "done",
                  output: 'match("UI-42") → true',
                  duration: Math.round(performance.now() - started),
                }
              : currentDemo,
        ),
      450,
    );
    return () => clearTimeout(timer);
  }, [state, demo.phase]);
  return (
    <section
      className={cn(
        "grid w-72 max-w-full gap-3 rounded-xl border border-[color:var(--border,color-mix(in_srgb,currentColor_12%,transparent))] bg-card p-4 text-card-foreground shadow-sm",
        className,
      )}
    >
      <header className="flex items-center gap-2 text-xs">
        <Terminal size={16} />
        <strong className="mr-auto">Консоль</strong>
        {current.duration !== undefined ? (
          <span className="font-mono text-muted-foreground">
            {current.duration} ms
          </span>
        ) : null}
      </header>
      <div
        role="status"
        className="grid min-h-16 min-w-0 content-start gap-2 rounded-lg bg-neutral-950 p-3 font-mono text-xs text-neutral-100 dark:border dark:border-white/10"
      >
        <span
          key={current.phase}
          className="flex items-center gap-2 motion-safe:animate-in motion-safe:fade-in"
        >
          <i
            aria-hidden
            className={cn(
              "size-1.5 rounded-full bg-current",
              busy ? "motion-safe:animate-pulse" : "",
            )}
          />
          {phaseLabel(current.phase)}
        </span>
        {current.output ? (
          <pre className="max-h-28 overflow-auto whitespace-pre-wrap wrap-anywhere border-t border-white/15 pt-2">
            {current.output}
          </pre>
        ) : null}
      </div>
      {showStop || showRun ? (
        <button
          type="button"
          className={secondary}
          onClick={
            showStop
              ? (onStop ?? (() => setDemo({ phase: "stopped" })))
              : () => setDemo({ phase: "compile" })
          }
        >
          {showStop ? <Square aria-hidden size={12} /> : <Play aria-hidden size={13} />}
          {showStop ? "Остановить" : "Повторить пример"}
        </button>
      ) : null}
      {current.phase === "error" && onErrorLocation ? (
        <button type="button" className={secondary} onClick={onErrorLocation}>
          К строке с ошибкой
        </button>
      ) : null}
    </section>
  );
}
