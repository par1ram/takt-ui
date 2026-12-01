// Ported from SmoothUI (https://smoothui.dev/docs/components/exposure-slider).
// Copyright (c) 2024 Eduardo Calvo. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { Sun, RotateCcw } from "lucide-react";
import { foldCover } from "@/lib/takt-art-fold";

function clampNumber(value: number, lo: number, hi: number) {
  if (!Number.isFinite(value)) return lo;
  return Math.min(hi, Math.max(lo, value));
}

function coverImage(src: string) {
  return "url(" + JSON.stringify(src) + ")";
}

function formatExposure(value: number) {
  return (value > 0 ? "+" : "") + value.toFixed(1) + " EV";
}

export function ExposureSlider({
  className,
  onChange,
  image = foldCover,
  min = -2,
  max = 2,
  defaultValue = 0,
  value,
  comparing,
  onCompareChange,
}: {
  className?: string;
  onChange?: (ev: number) => void;
  image?: string;
  min?: number;
  max?: number;
  defaultValue?: number;
  value?: number;
  comparing?: boolean;
  onCompareChange?: (comparing: boolean) => void;
}) {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  const [ev, setEv] = useState(() =>
    clampNumber(defaultValue, Math.min(min, max), Math.max(min, max)),
  );
  const [compareInternal, setCompareInternal] = useState(false);
  const compare = comparing ?? compareInternal;
  const [bounds, setBounds] = useState({ lo, hi });
  const shown = clampNumber(value ?? ev, lo, hi);
  if (bounds.lo !== lo || bounds.hi !== hi) {
    setBounds({ lo, hi });
    if (value === undefined) {
      const next = clampNumber(ev, lo, hi);
      if (next !== ev) setEv(next);
    }
  }
  const caption = formatExposure(shown);
  const span = hi - lo;
  const thumb = span === 0 ? 0 : ((shown - lo) / span) * 100;
  const neutral = clampNumber(0, lo, hi);
  function update(next: number) {
    const clamped = clampNumber(next, lo, hi);
    if (value === undefined) setEv(clamped);
    onChange?.(clamped);
  }
  return (
    <div
      className={cn(
        "w-60 overflow-hidden rounded-[21px] border border-black/15 bg-[#21242a] p-1.5 text-white shadow-xl",
        className,
      )}
    >
      <div className="relative h-[100px] overflow-hidden rounded-[16px]">
        <div
          role="img"
          aria-label="Предпросмотр экспозиции"
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: coverImage(image),
            filter: "brightness(" + Math.pow(2, shown) + ")",
          }}
        />
        {compareLayer(compare, image)}
        <button
          type="button"
          aria-pressed={compare}
          onClick={() => {
            const next = !compare;
            if (comparing === undefined) setCompareInternal(next);
            onCompareChange?.(next);
          }}
          className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] whitespace-nowrap rounded-full bg-black/75 px-2.5 py-1.5 text-[11px] text-white"
        >
          {compare ? "До / После" : "Сравнить с оригиналом"}
        </button>
        <output className="absolute top-2 right-2 rounded-full bg-black/65 px-2 py-0.5 font-mono text-[10px] tabular-nums">
          {caption}
        </output>
      </div>
      <div className="px-2 pt-2 pb-1">
        <div className="flex items-center gap-1.5 text-xs">
          <Sun size={14} />
          Экспозиция
          <button
            type="button"
            aria-label="Сбросить экспозицию"
            disabled={shown === neutral}
            className="ml-auto rounded p-1 disabled:opacity-40"
            onClick={() => update(neutral)}
          >
            <RotateCcw size={13} />
          </button>
        </div>
        <label className="relative block h-8 rounded focus-within:outline-2">
          <span
            className="absolute inset-x-1 top-2 h-3 text-white/40"
            style={{
              background:
                "repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px 5%)",
            }}
          />
          <span className="absolute inset-x-1 top-1 h-5 [container-type:inline-size]">
            <i
              aria-hidden
              className="absolute start-0 top-0 h-5 w-1 rounded-full bg-white shadow-md"
              style={{
                transform:
                  "translate3d(calc(" + thumb + " * 1cqi - 50%), 0, 0)",
              }}
            />
          </span>
          <input
            type="range"
            aria-label="Экспозиция"
            aria-valuetext={caption}
            min={lo}
            max={hi}
            step={0.1}
            value={shown}
            className="absolute inset-0 w-full cursor-ew-resize opacity-0"
            onChange={(event) => update(Number(event.target.value))}
          />
        </label>
      </div>
    </div>
  );
}

function compareLayer(compare: boolean, image: string) {
  if (!compare) return null;
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-cover bg-center [clip-path:inset(0_50%_0_0)]"
        style={{ backgroundImage: coverImage(image) }}
      />
      <i aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-white" />
    </>
  );
}
