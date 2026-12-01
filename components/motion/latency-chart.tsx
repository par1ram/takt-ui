"use client";

import {
  memo,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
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
  Tooltip,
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
}: {
  data: LatencySample[];
  series: "p50" | "p95";
  target: MotionValue<number>;
  visibility: MotionValue<number>;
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
    const t = progress - i;
    const a = data[i]?.[series];
    const b = data[j]?.[series];
    const x0 = xScale?.(i) ?? 0;
    const x1 = xScale?.(j) ?? x0;
    const x = x0 + (x1 - x0) * t * (1.5 + t * (t - 1.5));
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
  return (
    <g aria-hidden pointerEvents="none">
      <motion.line
        x1={x}
        x2={x}
        y1={plot.y}
        y2={plot.y + plot.height}
        stroke="var(--muted-foreground)"
        strokeOpacity={0.45}
        strokeDasharray="2 4"
      />
      <motion.g style={{ opacity: reduced ? 1 : visibility }}>
        <motion.g style={{ opacity }}>
          <motion.circle
            cx={x}
            cy={y}
            r={9}
            fill="var(--primary)"
            fillOpacity={0.14}
          />
          <motion.circle
            cx={x}
            cy={y}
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
  function inspect(point: { activeTooltipIndex?: number | string | null }) {
    if (point.activeTooltipIndex == null) return;
    const next = Number(point.activeTooltipIndex);
    if (Number.isInteger(next) && next >= 0 && next < data.length)
      onInspect(next);
  }
  return (
    <ChartContainer
      config={config}
      className="h-32 w-full aspect-auto"
      role="img"
      aria-label={title}
    >
      <AreaChart
        data={data}
        margin={{ left: 1, right: 7, top: 8, bottom: 0 }}
        onMouseMove={inspect}
        onClick={inspect}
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
          minTickGap={25}
          tickMargin={7}
          height={21}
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
        <Tooltip content={() => null} cursor={false} />
        <Area
          type="bumpX"
          dataKey={series}
          stroke="var(--color-latency)"
          fill={`url(#${gradient})`}
          strokeWidth={2.4}
          strokeLinecap="round"
          activeDot={false}
          dot={
            showDots && {
              r: 2,
              fill: "var(--color-latency)",
              strokeWidth: 0,
            }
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
  index: indexProp,
  onIndexChange,
}: {
  samples?: LatencySample[];
  title?: string;
  unit?: string;
  className?: string;
  loading?: boolean;
  index?: number;
  onIndexChange?: (index: number) => void;
}) {
  const [series, setSeries] = useState<"p50" | "p95">("p95");
  const [uncontrolled, setUncontrolled] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const pill = "latency-pill" + useId().replace(/:/g, "");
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
  const index =
    data.length === 0
      ? -1
      : Math.min(
          data.length - 1,
          Math.max(0, indexProp ?? uncontrolled ?? data.length - 1),
        );
  const sample = data[index];
  const target = useMotionValue(Math.max(0, index));
  const select = useCallback(
    (next: number) => {
      if (data.length === 0) return;
      const clamped = Math.min(data.length - 1, Math.max(0, next));
      if (indexProp === undefined) setUncontrolled(clamped);
      onIndexChange?.(clamped);
    },
    [data.length, indexProp, onIndexChange],
  );
  useLayoutEffect(() => {
    if (index >= 0) target.set(index);
  }, [index, target]);
  return (
    <Card
      aria-busy={loading}
      className={cn("w-full min-w-0 gap-0 p-4 text-left sm:p-5", className)}
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Activity size={16} className="text-primary" />
          {title}
        </h3>
        <div
          className="flex rounded-full border bg-muted/55 p-0.5"
          role="group"
          aria-label="Перцентиль"
        >
          {(["p50", "p95"] as const).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={series === key}
              onClick={() => setSeries(key)}
              className="relative isolate rounded-full px-2 py-1 font-mono text-[10px] font-semibold uppercase text-muted-foreground aria-pressed:text-primary"
            >
              {series === key && (
                <motion.span
                  aria-hidden
                  layoutId={pill}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 340, damping: 29 }
                  }
                  className="absolute inset-0 -z-10 rounded-full bg-card shadow-sm"
                />
              )}
              {key}
            </button>
          ))}
        </div>
      </header>
      {loading ? (
        <p className="py-8 text-sm text-muted-foreground" role="status">
          Загрузка измерений
        </p>
      ) : !sample ? (
        <p className="py-8 text-sm text-muted-foreground">Пока нет измерений</p>
      ) : (
        <>
          <div className="mt-4 flex items-baseline gap-1.5">
            <output className="text-4xl font-semibold tracking-tight tabular-nums">
              <MetricReading value={readingText(sample.reading[series])} />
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
                <ChevronLeft />
              </Button>
              <Button
                size="icon-xs"
                variant="ghost"
                aria-label="Следующий замер"
                disabled={index === data.length - 1}
                onClick={() => select(index + 1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
