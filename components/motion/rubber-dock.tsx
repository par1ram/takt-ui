"use client";
import { cn } from "@/lib/utils";
import { useRef, useState } from "react";
import {
  House,
  Folder,
  Calendar,
  Image as Picture,
  type LucideIcon,
} from "lucide-react";
import { ElasticIndicator } from "@/lib/takt-indicator";

const defaultItems: { label: string; icon: LucideIcon }[] = [
  { label: "Главная", icon: House },
  { label: "Файлы", icon: Folder },
  { label: "Календарь", icon: Calendar },
  { label: "Фото", icon: Picture },
];

function clampIndex(index: number, count: number) {
  if (count <= 0) return 0;
  return Math.max(0, Math.min(count - 1, index));
}

export function RubberDock({
  className,
  items = defaultItems,
  value,
  defaultIndex = 0,
  onSelect,
}: {
  className?: string;
  items?: readonly { label: string; icon: LucideIcon }[];
  /** Selected slot. Omit it to keep the selection inside the dock. */
  value?: number;
  defaultIndex?: number;
  onSelect?: (index: number) => void;
}) {
  const [internal, setInternal] = useState(defaultIndex);
  const [preview, setPreview] = useState<number | null>(null);
  const pointer = useRef<number | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const count = items.length;
  function slot(x: number) {
    const rect = rail.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || count === 0) return 0;
    return clampIndex(
      Math.floor((count * (x - rect.left)) / rect.width),
      count,
    );
  }
  function apply(index: number) {
    const next = clampIndex(index, count);
    if (value === undefined) setInternal(next);
    onSelect?.(next);
  }
  if (count === 0) return null;
  const selected = clampIndex(value ?? internal, count);
  const shown = preview === null ? selected : clampIndex(preview, count);
  const current = items[shown];
  return (
    <div className={cn("grid justify-items-center gap-2", className)}>
      <div className="rounded-2xl border border-foreground/10 bg-card p-1.5 text-card-foreground shadow-sm">
        <div
          ref={rail}
          role="group"
          aria-label="Панель приложений"
          className="relative flex touch-pan-y rounded-2xl"
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary) return;
            pointer.current = e.pointerId;
            const next = slot(e.clientX);
            setPreview((currentPreview) =>
              currentPreview === next ? currentPreview : next,
            );
          }}
          onPointerMove={(e) => {
            if (pointer.current !== e.pointerId) return;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Pointer capture is unavailable in some test environments.
            }
            const next = slot(e.clientX);
            setPreview((currentPreview) =>
              currentPreview === next ? currentPreview : next,
            );
          }}
          onPointerUp={(e) => {
            if (pointer.current !== e.pointerId) return;
            pointer.current = null;
            setPreview(null);
            apply(slot(e.clientX));
          }}
          onPointerCancel={() => {
            pointer.current = null;
            setPreview(null);
          }}
          onPointerLeave={(e) => {
            const captured = e.currentTarget.hasPointerCapture?.(e.pointerId);
            if (captured) return;
            pointer.current = null;
            setPreview(null);
          }}
        >
          <ElasticIndicator
            index={shown}
            count={count}
            className="bg-primary shadow-sm"
          />
          {items.map(({ label, icon: Icon }, i) => (
            <button
              key={label + ":" + i}
              type="button"
              aria-label={label}
              aria-pressed={selected === i}
              onClick={(e) => {
                if (e.detail === 0) apply(i);
              }}
              className={
                "relative grid size-11 place-items-center rounded-2xl " +
                (shown === i
                  ? "text-primary-foreground"
                  : "text-muted-foreground")
              }
            >
              <Icon size={18} />
            </button>
          ))}
        </div>
      </div>
      <output className="text-xs font-medium text-muted-foreground">
        {current ? current.label : ""}
      </output>
    </div>
  );
}
