import { memo, useCallback, useId, useMemo } from "react";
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
import { ChartContainer } from "@/components/ui/chart";
import type { LatencySample } from "./latency-chart";

const config = { latency: { color: "var(--primary)" } };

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
export default memo(function LatencyPlot({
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
