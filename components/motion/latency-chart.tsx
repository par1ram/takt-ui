"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Activity, ChevronLeft, ChevronRight } from "lucide-react";
import { useMotionValue } from "motion/react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MetricReading } from "@/lib/takt-metric-reading";
import { cn } from "@/lib/utils";

const LatencyPlot = lazy(() => import("./latency-plot"));

export type LatencySample = {
  label: string;
  p50: number | null;
  p95: number | null;
};
const example: LatencySample[] = [
  [84, 142],
  [79, 137],
  [93, 156],
  [88, 149],
  [104, 196],
  [117, 232],
  [97, 178],
  [91, 160],
  [94, 169],
  [83, 150],
  [78, 136],
  [81, 144],
].map(([p50, p95], i) => ({
  label: "10:" + String(i * 5).padStart(2, "0"),
  p50,
  p95,
}));

type LatencySeries = "p50" | "p95";

function seriesSlot(series: LatencySeries) {
  switch (series) {
    case "p50":
      return 0;
    case "p95":
      return 1;
    default: {
      const unexpected: never = series;
      void unexpected;
      return 1;
    }
  }
}

function samplesKey(samples: LatencySample[]) {
  return samples
    .map(
      (sample) =>
        sample.label + "\0" + String(sample.p50) + "\0" + String(sample.p95),
    )
    .join("\n");
}

type Reading =
  | { kind: "missing" }
  | { kind: "invalid"; text: string }
  | { kind: "value"; value: number };

function readingOf(value: number | null | undefined): Reading {
  if (value == null) return { kind: "missing" };
  if (typeof value !== "number" || Number.isNaN(value))
    return { kind: "invalid", text: "не число" };
  if (value === Infinity) return { kind: "invalid", text: "∞" };
  if (value === -Infinity) return { kind: "invalid", text: "−∞" };
  return { kind: "value", value };
}

function readingText(reading: Reading) {
  switch (reading.kind) {
    case "missing":
      return "—";
    case "invalid":
      return reading.text;
    case "value":
      return String(reading.value);
    default: {
      const unexpected: never = reading;
      void unexpected;
      return "";
    }
  }
}

function plotValue(reading: Reading) {
  switch (reading.kind) {
    case "value":
      return reading.value;
    case "missing":
    case "invalid":
      return null;
    default: {
      const unexpected: never = reading;
      void unexpected;
      return null;
    }
  }
}

function readingCaption(
  reading: Reading,
  series: "p50" | "p95",
  label: string,
) {
  switch (reading.kind) {
    case "missing":
      return "Нет замера · " + label;
    case "invalid":
      return "Некорректное значение · " + label;
    case "value":
      return (series === "p95" ? "95-й перцентиль" : "Медиана") + " · " + label;
    default: {
      const unexpected: never = reading;
      void unexpected;
      return label;
    }
  }
}

export function LatencyChart({
  samples = example,
  title = "Время ответа",
  unit = "мс",
  className,
  loading = false,
  error,
  index: indexProp,
  onIndexChange,
  series: seriesProp,
  defaultSeries = "p95",
  onSeriesChange,
}: {
  samples?: LatencySample[];
  title?: string;
  unit?: string;
  className?: string;
  loading?: boolean;
  error?: string;
  index?: number;
  onIndexChange?: (index: number) => void;
  series?: LatencySeries;
  defaultSeries?: LatencySeries;
  onSeriesChange?: (series: LatencySeries) => void;
}) {
  const sourceKey = samplesKey(samples);
  const [seenSamples, setSeenSamples] = useState(sourceKey);
  const [internalSeries, setInternalSeries] = useState<LatencySeries>(defaultSeries);
  const [uncontrolled, setUncontrolled] = useState<number | null>(null);
  if (seenSamples !== sourceKey) {
    setSeenSamples(sourceKey);
    setUncontrolled(null);
  }
  const series = seriesProp ?? internalSeries;
  const failure = typeof error === "string" ? error.trim() : "";
  const data = useMemo(
    () =>
      samples.map((sample, sampleIndex) => {
        const p50 = readingOf(sample.p50);
        const p95 = readingOf(sample.p95);
        return {
          label: sample.label,
          index: sampleIndex,
          p50: plotValue(p50),
          p95: plotValue(p95),
          reading: { p50, p95 },
        };
      }),
    [samples],
  );
  const position =
    data.length === 0
      ? -1
      : Math.min(
          data.length - 1,
          Math.max(0, indexProp != null && Number.isFinite(indexProp) ? indexProp : uncontrolled ?? data.length - 1),
        );
  const index = Math.round(position);
  const sample = failure.length > 0 || loading ? undefined : data[index];
  const target = useMotionValue(Math.max(0, position));
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const hadSamples = useRef(false);
  const select = useCallback(
    (next: number) => {
      if (data.length === 0) return;
      const clamped = Math.min(data.length - 1, Math.max(0, next));
      const nearest = Math.round(clamped);
      if (indexProp === undefined) setUncontrolled(clamped);
      onIndexChange?.(nearest);
    },
    [data.length, indexProp, onIndexChange],
  );
  function selectSeries(next: LatencySeries) {
    if (next === series) return;
    if (seriesProp === undefined) setInternalSeries(next);
    onSeriesChange?.(next);
  }
  useLayoutEffect(() => {
    if (position >= 0) target.set(position);
  }, [position, target]);
  useEffect(() => {
    if (
      failure.length === 0 &&
      !loading &&
      data.length === 0 &&
      hadSamples.current
    ) {
      emptyRef.current?.focus({ preventScroll: true });
    }
    hadSamples.current = data.length > 0;
  }, [data.length, failure, loading]);
  const reading = sample ? readingText(sample.reading[series]) : "";
  return (
    <Card
      aria-busy={loading && failure.length === 0}
      className={cn("w-full min-w-0 gap-0 p-4 text-left sm:p-5", className)}
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Activity aria-hidden size={16} className="text-primary" />
          {title}
        </h3>
        <div
          className="relative grid shrink-0 grid-cols-2 rounded-full border bg-muted p-0.5"
          role="group"
          aria-label="Перцентиль"
        >
          <span aria-hidden className="pointer-events-none absolute inset-0.5">
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-card shadow-xs motion-safe:transition-transform motion-reduce:transition-none"
              style={{ transform: "translateX(" + seriesSlot(series) * 100 + "%)" }}
            />
          </span>
          {(["p50", "p95"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={series === key}
              onClick={() => selectSeries(key)}
              className="relative rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-muted-foreground aria-pressed:text-primary"
            >
              {key}
            </button>
          ))}
        </div>
      </header>
      {failure.length > 0 ? (
        <p
          tabIndex={0}
          role="alert"
          className="py-8 text-sm text-muted-foreground outline-none"
        >
          {failure}
        </p>
      ) : loading ? (
        <p
          tabIndex={0}
          role="status"
          className="py-8 text-sm text-muted-foreground outline-none"
        >
          Загрузка измерений
        </p>
      ) : !sample ? (
        <p
          ref={emptyRef}
          tabIndex={0}
          role="status"
          className="py-8 text-sm text-muted-foreground outline-none"
        >
          Пока нет измерений
        </p>
      ) : (
        <>
          <div className="mt-4 flex items-baseline gap-1.5">
            <output
              className="text-4xl font-semibold tracking-tight tabular-nums"
              aria-label={title + " " + series + " " + reading + " " + unit}
            >
              <MetricReading value={reading} />
            </output>
            <span className="text-sm text-muted-foreground">{unit}</span>
          </div>
          <p className="mb-2 text-xs text-muted-foreground">
            {readingCaption(sample.reading[series], series, sample.label)}
          </p>
          <Suspense fallback={<div data-slot="chart" className="h-36 w-full" />}>
            <LatencyPlot
              data={data}
              series={series}
              title={title}
              target={target}
              onInspect={select}
            />
          </Suspense>
          <div className="mt-3 flex items-center justify-between gap-2 border-t pt-2">
            <span className="font-mono text-[11px] text-muted-foreground">
              {data[0].label} – {data[data.length - 1].label}
            </span>
            <div className="flex gap-1">
              <Button
                size="icon-xs"
                variant="ghost"
                aria-label="Предыдущий замер"
                disabled={index <= 0}
                onClick={() => select(index - 1)}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <Button
                size="icon-xs"
                variant="ghost"
                aria-label="Следующий замер"
                disabled={index === data.length - 1}
                onClick={() => select(index + 1)}
              >
                <ChevronRight aria-hidden />
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
