"use client";

import { type CSSProperties, useId, useLayoutEffect, useRef, useState } from "react";
import { ListFilter } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Card } from "@/components/ui/card";
import { MetricReading } from "@/lib/takt-metric-reading";
import { cn } from "@/lib/utils";

export type FunnelStage = { id: string; label: string; count: number };
const example: FunnelStage[] = [
  { id: "enrolled", label: "Записались", count: 1240 },
  { id: "started", label: "Начали урок", count: 986 },
  { id: "submitted", label: "Сдали практику", count: 735 },
  { id: "finished", label: "Завершили курс", count: 618 },
];
function validCount(count: number) {
  return Number.isSafeInteger(count) && count >= 0;
}

export function ConversionFunnel({
  stages = example,
  title = "Воронка обучения",
  locale = "ru-RU",
  value: valueProp,
  defaultValue,
  onSelect,
  className,
}: {
  stages?: FunnelStage[];
  title?: string;
  locale?: string;
  value?: string;
  defaultValue?: string;
  onSelect?: (id: string) => void;
  className?: string;
}) {
  const stagesKey = stages
    .map((stage) => stage.id + "\0" + stage.label + "\0" + stage.count)
    .join("\n");
  const [seen, setSeen] = useState(stagesKey);
  const [internal, setInternal] = useState(defaultValue);
  const empty = useRef<HTMLParagraphElement>(null);
  const invalidList = useRef<HTMLUListElement>(null);
  const inside = useRef(false);
  // null is "not known yet". Treating it as reduced would freeze the first
  // frame at scale 0 for people who did not ask for reduced motion.
  const reduce = useReducedMotion() === true;
  const titleId = useId();
  if (seen !== stagesKey) {
    setSeen(stagesKey);
    setInternal(defaultValue);
  }
  const value = valueProp ?? internal;
  const selectable = stages.filter((stage) => validCount(stage.count));
  const requested = selectable.findIndex((stage) => stage.id === value);
  const current = requested >= 0 ? selectable[requested] : selectable.at(-1);
  const position = current
    ? stages.findIndex((stage) => stage.id === current.id)
    : -1;
  const previous = position > 0 ? stages[position - 1] : undefined;
  const format = new Intl.NumberFormat(locale);
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  });
  const max = selectable.reduce(
    (largest, item) => Math.max(largest, item.count),
    1,
  );
  const first = stages[0];
  const last = stages.at(-1);
  const conversion =
    first &&
    last &&
    validCount(first.count) &&
    validCount(last.count) &&
    first.count > 0
      ? percent.format(last.count / first.count)
      : "—";
  function choose(id: string) {
    if (valueProp === undefined) setInternal(id);
    onSelect?.(id);
  }
  useLayoutEffect(() => {
    if (current || !inside.current) return;
    (stages.length === 0 ? empty.current : invalidList.current)?.focus();
  }, [current, stages.length]);
  return (
    <Card
      className={cn("w-full min-w-0 gap-0 p-4 text-left sm:p-5", className)}
      onFocusCapture={() => {
        inside.current = true;
      }}
      onBlurCapture={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        if (!current) return;
        inside.current = false;
      }}
    >
      <h3 id={titleId} className="flex items-center gap-2 text-sm font-semibold">
        <ListFilter size={16} />
        {title}
      </h3>
      {stages.length === 0 ? (
        <p
          ref={empty}
          tabIndex={0}
          role="status"
          className="py-8 text-sm text-muted-foreground outline-none"
        >
          Нет данных по этапам
        </p>
      ) : !current ? (
        <ul
          ref={invalidList}
          tabIndex={0}
          role="status"
          className="mt-4 grid gap-2 text-sm outline-none"
        >
          {stages.map((stage) => (
            <li key={stage.id}>
              {stage.label}
              <span className="ml-2 text-muted-foreground">Нет наблюдения</span>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <div className="mt-4 text-4xl font-semibold tracking-tight tabular-nums">
            <MetricReading value={conversion} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            От первого до последнего этапа
          </p>
          <motion.div
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true }}
            role="group"
            aria-labelledby={titleId}
            className="relative mt-3 grid gap-0.5"
          >
            {stages.map((stage, i) => {
              if (!validCount(stage.count)) {
                return (
                  <div key={stage.id} className="rounded-lg px-1.5 py-1.5 text-left text-xs">
                    <span>{stage.label}</span>
                    <span className="ml-2 text-muted-foreground">
                      Нет наблюдения
                    </span>
                  </div>
                );
              }
              const fraction = stage.count / max;
              const prior = stages[i - 1];
              const loss =
                prior && validCount(prior.count)
                  ? Math.max(0, (prior.count - stage.count) / max)
                  : 0;
              const active = stage.id === current.id;
              return (
                <button
                  type="button"
                  key={stage.id}
                  aria-pressed={stage.id === current.id}
                  onClick={() => choose(stage.id)}
                  className="group relative isolate rounded-lg px-1.5 py-1.5 text-left hover:bg-muted/60 focus-visible:outline-offset-0"
                >
                  {stage.id === current.id ? (
                    <span
                      aria-hidden
                      className="absolute inset-0 -z-10 rounded-lg bg-muted/70 motion-safe:animate-in motion-safe:fade-in"
                    />
                  ) : null}
                  <span className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                    <span>{stage.label}</span>
                    <span className="font-mono tabular-nums">
                      {format.format(stage.count)}
                    </span>
                  </span>
                  <span className="relative block h-2 rounded-full bg-muted">
                    <motion.span
                      variants={{
                        hidden: { scaleX: 0 },
                        shown: { scaleX: fraction },
                      }}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : {
                              type: "spring",
                              stiffness: 180,
                              damping: 25,
                              delay: Math.min(i, 6) * 0.055,
                            }
                      }
                      style={{ "--stage-ratio": fraction } as CSSProperties}
                      className="block h-full origin-left rounded-full motion-reduce:transform-[scaleX(var(--stage-ratio))]! bg-primary/50 group-aria-pressed:bg-primary"
                    />
                    {loss > 0 ? (
                      <span
                        aria-hidden
                        data-loss=""
                        className="absolute inset-y-0 left-0 w-full origin-left rounded-r-full text-primary/35 motion-safe:transition-transform"
                        style={{
                          transform: `translateX(${fraction * 100}%) scaleX(${active ? loss : 0})`,
                          backgroundImage:
                            "repeating-linear-gradient(120deg, transparent 0 2px, currentColor 2px 3px)",
                        }}
                      />
                    ) : null}
                    {fraction > 0 ? (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-y-0 left-0 w-full origin-left"
                        style={{ transform: `scaleX(${fraction})` }}
                      >
                        {active ? (
                          <span
                            className="absolute -inset-y-0.5 right-0 w-1 origin-right rounded-full bg-primary ring-1 ring-card"
                            style={{ transform: `scaleX(${1 / fraction})` }}
                          />
                        ) : null}
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </motion.div>
          <div
            aria-live="polite"
            className="mt-3 flex flex-wrap items-center justify-between gap-1 border-t pt-2 text-xs"
          >
            <span className="text-muted-foreground">
              {previous ? "От предыдущего этапа" : "Базовая группа"}
            </span>
            <strong className="tabular-nums">
              <MetricReading
                value={
                  !previous
                    ? format.format(current.count)
                    : validCount(previous.count) && previous.count > 0
                      ? percent.format(current.count / previous.count)
                      : "—"
                }
              />
            </strong>
          </div>
        </>
      )}
    </Card>
  );
}
