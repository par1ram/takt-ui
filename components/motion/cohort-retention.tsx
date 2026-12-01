"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Grid2X2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Card } from "@/components/ui/card";
import { MetricReading } from "@/lib/takt-metric-reading";
import { cn } from "@/lib/utils";

export type RetentionCohort = {
  id: string;
  label: string;
  size: number;
  retained: (number | null)[];
};
const example: RetentionCohort[] = [
  {
    id: "april-1",
    label: "01 апр",
    size: 100,
    retained: [100, 78, 62, 56, 51],
  },
  {
    id: "april-8",
    label: "08 апр",
    size: 120,
    retained: [120, 99, 81, 72, null],
  },
  {
    id: "april-15",
    label: "15 апр",
    size: 110,
    retained: [110, 89, 73, null, null],
  },
  {
    id: "april-22",
    label: "22 апр",
    size: 95,
    retained: [95, 80, null, null, null],
  },
];
type GridKey =
  | "ArrowLeft"
  | "ArrowRight"
  | "ArrowUp"
  | "ArrowDown"
  | "Home"
  | "End";

function isGridKey(key: string): key is GridKey {
  switch (key) {
    case "ArrowLeft":
    case "ArrowRight":
    case "ArrowUp":
    case "ArrowDown":
    case "Home":
    case "End":
      return true;
    default:
      return false;
  }
}

function arrowDelta(
  key: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown",
): [number, number] {
  switch (key) {
    case "ArrowLeft":
      return [0, -1];
    case "ArrowRight":
      return [0, 1];
    case "ArrowUp":
      return [-1, 0];
    case "ArrowDown":
      return [1, 0];
    default: {
      const exhaustive: never = key;
      return exhaustive;
    }
  }
}

function nextCell(
  cohorts: RetentionCohort[],
  periods: number,
  rowIndex: number,
  period: number,
  key: GridKey,
): { id: string; period: number } | null {
  switch (key) {
    case "ArrowLeft":
    case "ArrowRight":
    case "ArrowUp":
    case "ArrowDown": {
      const [rowStep, columnStep] = arrowDelta(key);
      let row = rowIndex + rowStep;
      let column = period + columnStep;
      while (
        row >= 0 &&
        column >= 0 &&
        row < cohorts.length &&
        column < periods
      ) {
        const cohort = cohorts[row];
        if (cohort && observed(cohort.retained[column], cohort.size))
          return { id: cohort.id, period: column };
        row += rowStep;
        column += columnStep;
      }
      return null;
    }
    case "Home":
    case "End": {
      const cohort = cohorts[rowIndex];
      if (!cohort) return null;
      const indexes = cohort.retained.flatMap((item, index) =>
        observed(item, cohort.size) ? [index] : [],
      );
      const edge = key === "Home" ? indexes[0] : indexes[indexes.length - 1];
      if (edge === undefined || edge === period) return null;
      return { id: cohort.id, period: edge };
    }
    default: {
      const exhaustive: never = key;
      return exhaustive;
    }
  }
}

function observed(
  value: number | null | undefined,
  size: number,
): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value <= size &&
    Number.isSafeInteger(size) &&
    size > 0
  );
}
export function CohortRetention({
  cohorts = example,
  title = "Удержание по когортам",
  periodLabel = "Неделя",
  locale = "ru-RU",
  value: valueProp,
  defaultValue,
  onSelect,
  className,
}: {
  cohorts?: RetentionCohort[];
  title?: string;
  periodLabel?: string;
  locale?: string;
  value?: { id: string; period: number };
  defaultValue?: { id: string; period: number };
  onSelect?: (id: string, period: number) => void;
  className?: string;
}) {
  const cohortsKey = cohorts
    .map(
      (cohort) =>
        cohort.id + "\0" + cohort.size + "\0" + cohort.retained.join(","),
    )
    .join("\n");
  const [seen, setSeen] = useState(cohortsKey);
  const [internal, setInternal] = useState(defaultValue);
  const grid = useRef<HTMLTableElement>(null);
  const empty = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const inside = useRef(false);
  // null is "not known yet". Treating it as reduced would hold the first
  // frame at the hidden pose for people who did not ask for reduced motion.
  const reduce = useReducedMotion() === true;
  if (seen !== cohortsKey) {
    setSeen(cohortsKey);
    setInternal(defaultValue);
  }
  const value = valueProp ?? internal;
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
  });
  const periods = cohorts.reduce(
    (max, c) => Math.max(max, c.retained.length),
    0,
  );
  const requested = cohorts.find((c) => c.id === value?.id);
  const hasSelection =
    requested &&
    value &&
    observed(requested.retained[value.period], requested.size);
  const row = hasSelection
    ? requested
    : cohorts.find((c) => c.retained.some((v) => observed(v, c.size)));
  const period =
    hasSelection && value
      ? value.period
      : (row?.retained.findLastIndex((v) => observed(v, row.size)) ?? -1);
  const count = row?.retained[period];
  useLayoutEffect(() => {
    if (moveFocus.current) {
      moveFocus.current = false;
      grid.current?.querySelector<HTMLElement>("[aria-pressed='true']")?.focus();
      return;
    }
    if (row || !inside.current) return;
    empty.current?.focus();
  }, [row, period]);
  function choose(id: string, nextPeriod: number, focus: boolean) {
    if (focus) moveFocus.current = true;
    if (valueProp === undefined) setInternal({ id, period: nextPeriod });
    onSelect?.(id, nextPeriod);
  }
  function onGridKey(event: ReactKeyboardEvent<HTMLTableElement>) {
    if (!isGridKey(event.key) || !row) return;
    const rowIndex = cohorts.findIndex((cohort) => cohort.id === row.id);
    const next = nextCell(cohorts, periods, rowIndex, period, event.key);
    if (!next) return;
    event.preventDefault();
    choose(next.id, next.period, true);
  }
  return (
    <Card
      className={cn("w-full min-w-0 gap-0 p-4 text-left sm:p-5", className)}
      onFocusCapture={() => {
        inside.current = true;
      }}
      onBlurCapture={(event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) return;
        if (!row) return;
        inside.current = false;
      }}
    >
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Grid2X2 size={16} />
        {title}
      </h3>
      {!periods || !row ? (
        <div
          ref={empty}
          role="grid"
          tabIndex={0}
          aria-label={title}
          className="py-8 text-sm text-muted-foreground outline-none"
        >
          <p role="status">Нет наблюдений</p>
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-baseline gap-2">
            <output className="text-4xl font-semibold tracking-tight tabular-nums">
              <MetricReading value={percent.format((count ?? 0) / row.size)} />
            </output>
            <span className="text-xs text-muted-foreground">
              {periodLabel} {period}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {row.label} · {count} / {row.size}
          </p>
          <div className="mt-3 overflow-x-auto p-1">
            <motion.table
              ref={grid}
              initial="hidden"
              whileInView="shown"
              viewport={{ once: true }}
              role="grid"
              aria-label={title}
              onKeyDown={onGridKey}
              className="w-full border-separate border-spacing-1 text-center text-[10px] tabular-nums"
            >
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="text-left font-medium text-muted-foreground"
                  >
                    Когорта
                  </th>
                  {Array.from({ length: periods }, (_, i) => (
                    <th
                      scope="col"
                      key={i}
                      className="relative pb-1 font-mono font-normal text-muted-foreground"
                    >
                      <span className="sr-only">{periodLabel} </span>
                      {i}
                      {period === i ? (
                        <span
                          aria-hidden
                          className="absolute inset-x-1/4 bottom-0 h-0.5 origin-center rounded-full bg-primary/55 motion-safe:animate-in motion-safe:zoom-in-0"
                        />
                      ) : null}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cohorts.map((cohort, rowIndex) => (
                  <tr key={cohort.id}>
                    <th
                      scope="row"
                      className="pr-1 text-left font-medium whitespace-nowrap"
                    >
                      {cohort.label}
                    </th>
                    {Array.from({ length: periods }, (_, i) => {
                      const value = cohort.retained[i];
                      if (!observed(value, cohort.size))
                        return (
                          <td
                            key={i}
                            aria-label="Нет наблюдения"
                            className="rounded-md bg-muted/45 text-muted-foreground"
                          >
                            —
                          </td>
                        );
                      const ratio = value / cohort.size;
                      // Two tonal ranges keep printed values legible in either theme.
                      const strong = ratio >= 0.75;
                      const tint = strong
                        ? 82 + (ratio - 0.75) * 72
                        : 5 + ratio * 44;
                      const active = cohort.id === row.id && i === period;
                      return (
                        <td key={i}>
                          <motion.button
                            type="button"
                            tabIndex={active ? 0 : -1}
                            aria-pressed={active}
                            aria-label={[
                              cohort.label,
                              periodLabel + " " + i,
                              percent.format(ratio),
                            ].join(", ")}
                            onClick={() => choose(cohort.id, i, false)}
                            whileTap={reduce ? undefined : { scale: 0.94 }}
                            variants={{
                              hidden: { opacity: 0.25, y: 5, scale: 0.88 },
                              shown: {
                                opacity: 1,
                                y: 0,
                                scale: 1,
                                transition: reduce
                                  ? { duration: 0 }
                                  : {
                                      type: "spring",
                                      stiffness: 260,
                                      damping: 26,
                                      delay: Math.min(rowIndex + i, 8) * 0.042,
                                    },
                              },
                            }}
                            className="relative block h-8 w-full min-w-7 motion-reduce:opacity-100! motion-reduce:transform-none! motion-safe:transition-colors motion-safe:duration-300 rounded-md px-0.5 font-mono outline-offset-1"
                            style={{
                              backgroundColor: `color-mix(in srgb, var(--primary) ${Math.round(tint)}%, var(--card))`,
                              color: strong
                                ? "var(--primary-foreground)"
                                : "var(--card-foreground)",
                            }}
                          >
                            {active ? (
                              <span
                                aria-hidden
                                className="pointer-events-none absolute -inset-0.5 rounded-[inherit] border-2 border-primary shadow-[inset_0_0_0_1px_var(--card)] motion-safe:animate-in motion-safe:zoom-in-95"
                              />
                            ) : null}
                            {percent.format(ratio)}
                          </motion.button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </motion.table>
          </div>
          <div className="mt-3 flex items-center gap-2 border-t pt-2 text-[11px] text-muted-foreground">
            <span>—</span>
            <span>Нет наблюдения</span>
          </div>
        </>
      )}
    </Card>
  );
}
