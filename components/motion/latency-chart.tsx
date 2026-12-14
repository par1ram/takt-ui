"use client";

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Activity, ChevronLeft, ChevronRight } from "lucide-react";
import {
  motion,
  useMotionValue,
  type MotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  DefaultZIndexes,
  ZIndexLayer,
  usePlotArea,
  useXAxisScale,
  useYAxisScale,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChartContainer } from "@/components/ui/chart";
import { MetricReading } from "@/lib/takt-metric-reading";
import { cn } from "@/lib/utils";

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
const config = { latency: { color: "var(--primary)" } };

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

// Recharts' bumpX curve puts both horizontal control points at the segment midpoint.
function TraceCursor({
  data,
  series,
  target,
  visibility,
  onInspect,
}: {
  data: LatencySample[];
  series: "p50" | "p95";
  target: MotionValue<number>;
  visibility: MotionValue<number>;
  onInspect: (position: number) => void;
}) {
  const xScale = useXAxisScale();
  const yScale = useYAxisScale();
  const plot = usePlotArea();
  const reduced = useReducedMotion();
  const follow = useSpring(target, {
    stiffness: 320,
    damping: 34,
    mass: 0.8,
    restDelta: 0.0001,
  });
  const position = reduced ? target : follow;
  const point = useTransform(() => {
    const progress = Math.min(data.length - 1, Math.max(0, position.get()));
    const i = Math.floor(progress);
    const j = Math.min(i + 1, data.length - 1);
    const fraction = progress - i;
    // Invert bumpX's cubic x(t). X follows the pointer at constant speed
    // while y follows the actual curve, including its horizontal tangents.
    const t = fraction === 0 ? 0 : 0.5 + Math.sinh(Math.asinh(4 * fraction - 2) / 3);
    const a = data[i]?.[series];
    const b = data[j]?.[series];
    const x0 = xScale?.(i) ?? 0;
    const x1 = xScale?.(j) ?? x0;
    const x = x0 + (x1 - x0) * fraction;
    const value =
      t === 0
        ? a
        : a != null && b != null
          ? a + (b - a) * t * t * (3 - 2 * t)
          : null;
    return { x, y: value == null ? undefined : yScale?.(value) };
  });
  const x = useTransform(point, (p) => p.x);
  const y = useTransform(point, (p) => p.y ?? 0);
  const opacity = useTransform(point, (p) => (p.y == null ? 0 : 1));
  if (!plot) return null;
  function inspect(event: React.MouseEvent<SVGRectElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width) onInspect(((event.clientX - box.left) / box.width) * (data.length - 1));
  }
  return (
    <g aria-hidden>
      <rect
        {...plot}
        fill="transparent"
        onPointerMove={inspect}
        onClick={inspect}
      />
      <motion.g
        pointerEvents="none"
        style={{
          x,
          opacity: reduced ? 1 : visibility,
          transformBox: "view-box",
        }}
      >
        <line
          x1={0}
          x2={0}
          y1={plot.y}
          y2={plot.y + plot.height}
          stroke="var(--muted-foreground)"
          strokeOpacity={0.45}
          strokeDasharray="2 4"
        />
        <motion.g style={{ y, opacity, transformBox: "view-box" }}>
          <circle cx={0} cy={0} r={9} fill="var(--primary)" fillOpacity={0.14} />
          <circle
            cx={0}
            cy={0}
            r={4}
            fill="var(--primary)"
            stroke="var(--card)"
            strokeWidth={2}
          />
        </motion.g>
      </motion.g>
    </g>
  );
}

// Scrubbing updates the readout and spring without restarting the area transition.
const LatencyPlot = memo(function LatencyPlot({
  data,
  series,
  title,
  target,
  onInspect,
}: {
  data: (LatencySample & { index: number })[];
  series: "p50" | "p95";
  title: string;
  target: MotionValue<number>;
  onInspect: (index: number) => void;
}) {
  const gradient = "latency" + useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const visibility = useMotionValue(1);
  const hideCursor = useCallback(() => visibility.set(0), [visibility]);
  const showCursor = useCallback(() => visibility.set(1), [visibility]);
  const bounds = useMemo(() => {
    let min = 0;
    let max = 0;
    for (const point of data) {
      if (typeof point.p50 === "number") {
        min = Math.min(min, point.p50);
        max = Math.max(max, point.p50);
      }
      if (typeof point.p95 === "number") {
        min = Math.min(min, point.p95);
        max = Math.max(max, point.p95);
      }
    }
    const lower = Math.min(0, min);
    return { lower, upper: Math.max(lower + 1, max) };
  }, [data]);
  const showDots = useMemo(
    () => data.length === 1 || data.some((sample) => sample[series] === null),
    [data, series],
  );
  return (
    <ChartContainer
      config={config}
      className="h-36 w-full aspect-auto"
      role="img"
      aria-label={title}
    >
      <AreaChart
        data={data}
        margin={{ left: 1, right: 10, top: 10, bottom: 3 }}
        accessibilityLayer={false}
      >
        <defs>
          <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="var(--color-latency)" stopOpacity={0.18} />
            <stop offset="1" stopColor="var(--color-latency)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="2 4" />
        <XAxis
          dataKey="index"
          type="category"
          tickFormatter={(i) => data[i]?.label ?? ""}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
          minTickGap={16}
          tickMargin={7}
          height={30}
        />
        <YAxis
          domain={[bounds.lower, bounds.upper]}
          allowDecimals={
            Math.max(Math.abs(bounds.lower), Math.abs(bounds.upper)) < 2
          }
          width={33}
          tickCount={4}
          tickLine={false}
          axisLine={false}
        />
        <Area
          type="bumpX"
          dataKey={series}
          stroke="var(--color-latency)"
          fill={`url(#${gradient})`}
          strokeWidth={2.4}
          strokeLinecap="round"
          activeDot={false}
          dot={
            showDots
              ? {
                  r: 2,
                  fill: "var(--color-latency)",
                  strokeWidth: 0,
                }
              : false
          }
          isAnimationActive={!reduce}
          animationDuration={620}
          animationEasing="ease-in-out"
          animationBegin={0}
          onAnimationStart={hideCursor}
          onAnimationEnd={showCursor}
        />
        <ZIndexLayer zIndex={DefaultZIndexes.scatter}>
          <TraceCursor
            data={data}
            target={target}
            series={series}
            visibility={visibility}
            onInspect={onInspect}
          />
        </ZIndexLayer>
      </AreaChart>
    </ChartContainer>
  );
});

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
          <LatencyPlot
            data={data}
            series={series}
            title={title}
            target={target}
            onInspect={select}
          />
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
