// Ported from Kokonut UI (https://kokonutui.com/docs/cards/boarding-pass).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { cn } from "@/lib/utils";
import { useId, useState } from "react";
import { Plane, ChevronDown } from "lucide-react";
export function BoardingPass({
  className,
  from = "LIS",
  to = "OSL",
  flight = "TK 024",
  seat = "12A",
  gate = "B12",
  boarding = "10:05",
}: {
  className?: string;
  from?: string;
  to?: string;
  flight?: string;
  seat?: string;
  gate?: string;
  boarding?: string;
}) {
  const [open, setOpen] = useState(false);
  const baseId = useId();
  const titleId = baseId + "-title";
  const routeId = baseId + "-route";
  const detailsId = baseId + "-details";
  const barcodeId = baseId + "-barcode";
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-labelledby={titleId + " " + routeId}
      aria-describedby={detailsId + " " + barcodeId}
      className={cn(
        "w-64 max-w-full overflow-hidden rounded-xl border border-foreground/10 bg-[#f3f4ed] text-left text-[#222924] shadow-[0_4px_7px_#0001,0_16px_24px_-14px_#0005] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2",
        className,
      )}
      onClick={() => setOpen((current) => !current)}
    >
      <span
        id={titleId}
        className="flex items-center justify-between bg-[#254638] px-4 py-2 text-[11px] font-medium tracking-wide text-white"
      >
        <span className="flex items-center gap-1.5">
          <Plane size={12} aria-hidden /> Посадочный талон
        </span>
        <span className="font-mono">{flight}</span>
      </span>
      <span
        id={routeId}
        className="flex items-center gap-3 px-4 pt-3 text-3xl font-semibold tracking-tighter"
      >
        {from}
        <i className="h-px flex-1 border-t border-dashed border-[#879a8f]" />
        <Plane size={15} aria-hidden className="rotate-45" />
        <i className="h-px flex-1 border-t border-dashed border-[#879a8f]" />
        {to}
      </span>
      <span id={detailsId} className="flex justify-between px-4 py-2">
        {(
          [
            ["Выход", gate],
            ["Посадка", boarding],
            ["Место", seat],
          ] as const
        ).map(([label, value]) => (
          <span key={label}>
            <small className="block text-[9px] text-[#58665f]">{label}</small>
            <strong className="font-mono text-sm">{value}</strong>
          </span>
        ))}
      </span>
      <span
        id={barcodeId}
        className="relative flex items-center justify-between before:absolute before:top-[-4px] before:-left-1 before:size-2 before:rounded-full before:bg-background after:absolute after:top-[-4px] after:-right-1 after:size-2 after:rounded-full after:bg-background border-t border-dashed border-[#a3ada5] px-4 py-2 text-[10px]"
      >
        Штрихкод
        <ChevronDown
          size={14}
          aria-hidden
          className={
            (open ? "rotate-180 " : "") + "motion-safe:transition-transform"
          }
        />
      </span>
      {open ? (
        <span
          aria-hidden
          className="mx-4 mb-3 block h-6 motion-safe:animate-in motion-safe:slide-in-from-top-1"
          style={{
            background:
              "repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px 3px,currentColor 3px 6px,transparent 6px 8px,currentColor 8px 10px,transparent 10px 13px)",
          }}
        />
      ) : null}
    </button>
  );
}
