"use client";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FileText, RefreshCw } from "lucide-react";
import { panel } from "@/lib/takt-surface";

const pullThreshold = 88;
const pullLimit = 96;

export type PullRefreshEntry = {
  title: string;
  detail?: string;
};

function FileRow({ title, detail }: PullRefreshEntry) {
  return (
    <span className="flex items-center gap-2.5 border-y py-3">
      <FileText size={18} className="text-muted-foreground" />
      <span className="grid gap-0.5">
        <b className="text-xs">{title}</b>
        {detail ? (
          <span className="text-[11px] text-muted-foreground">{detail}</span>
        ) : null}
      </span>
    </span>
  );
}

export function PullRefresh({
  className,
  onRefresh,
  items,
  children,
  label = "Обновить",
}: {
  className?: string;
  onRefresh?: (signal: AbortSignal) => void | Promise<void>;
  /** List the parent can replace when onRefresh resolves. */
  items?: readonly PullRefreshEntry[];
  /** Custom list slot. Wins over items. */
  children?: ReactNode;
  /** Accessible name of the refresh button, separate from any file title. */
  label?: string;
}) {
  const itemsKey =
    items === undefined
      ? "\0default"
      : items.map((item) => item.title + "\0" + (item.detail ?? "")).join("\n");
  const [seenItems, setSeenItems] = useState(itemsKey);
  const [count, setCount] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const [armed, setArmed] = useState(false);
  if (seenItems !== itemsKey) {
    setSeenItems(itemsKey);
    setError(false);
  }
  const root = useRef<HTMLDivElement>(null);
  const grip = useRef<{ id: number; y: number } | null>(null);
  const armedRef = useRef(false);
  const pending = useRef(false),
    suppress = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const flight = useRef(0);
  useEffect(() => () => abortRef.current?.abort(), []);
  function release() {
    grip.current = null;
    const node = root.current;
    if (node) {
      node.removeAttribute("data-pulling");
      node.style.removeProperty("--pull");
    }
    if (!armedRef.current) return;
    armedRef.current = false;
    setArmed(false);
  }
  function arm(dy: number) {
    const next = dy >= pullThreshold;
    if (armedRef.current === next) return;
    armedRef.current = next;
    setArmed(next);
  }
  async function refresh() {
    if (pending.current) return;
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    const id = flight.current + 1;
    flight.current = id;
    pending.current = true;
    setBusy(true);
    setError(false);
    try {
      await onRefresh?.(controller.signal);
      if (flight.current !== id || controller.signal.aborted) return;
      setCount((n) => n + 1);
    } catch {
      if (flight.current !== id || controller.signal.aborted) return;
      setError(true);
    } finally {
      if (flight.current === id) {
        pending.current = false;
        setBusy(false);
        abortRef.current = null;
      }
    }
  }
  const list =
    children !== undefined ? (
      children
    ) : items !== undefined ? (
      items.length > 0 ? (
        <span className="grid">
          {items.map((item, index) => (
            <FileRow
              key={item.title + ":" + index}
              title={item.title}
              detail={item.detail}
            />
          ))}
        </span>
      ) : null
    ) : (
      <FileRow
        title="Макет студии.fig"
        detail={count > 0 ? "Синхронизировано" : "Локальная версия"}
      />
    );
  return (
    <div
      ref={root}
      className={cn(panel + " group grid w-64 max-w-full gap-2", className)}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        if (e.target instanceof Element && e.target.closest("button")) return;
        grip.current = { id: e.pointerId, y: e.clientY };
        e.currentTarget.setAttribute("data-pulling", "");
        suppress.current = false;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Pointer capture is unavailable in some test environments.
        }
      }}
      onPointerMove={(e) => {
        const g = grip.current;
        if (!g || g.id !== e.pointerId) return;
        const dy = e.clientY - g.y;
        if (Math.abs(dy) > 4) suppress.current = true;
        arm(dy);
        e.currentTarget.style.setProperty(
          "--pull",
          Math.max(0, Math.min(pullLimit, dy)) + "px",
        );
      }}
      onPointerUp={(e) => {
        const g = grip.current;
        if (!g || g.id !== e.pointerId) return;
        const ready = e.clientY - g.y >= pullThreshold;
        release();
        if (ready) {
          suppress.current = true;
          void refresh();
        }
      }}
      onPointerCancel={() => {
        suppress.current = true;
        release();
      }}
      onLostPointerCapture={() => {
        if (grip.current) release();
      }}
    >
      <span className="flex items-center justify-between gap-2">
        <strong className="text-sm">Недавние файлы</strong>
        <button
          type="button"
          disabled={busy}
          className={
            "relative grid size-8 place-items-center rounded-full " +
            (armed
              ? "bg-primary text-primary-foreground"
              : "bg-muted")
          }
          onClick={(e) => {
            if (e.detail === 0 || !suppress.current) void refresh();
            suppress.current = false;
          }}
        >
          <span className={busy ? "motion-safe:animate-spin" : ""}>
            <RefreshCw aria-hidden size={14} />
          </span>
          <span className="sr-only">{label}</span>
        </button>
      </span>
      <div className="touch-pan-x motion-safe:translate-y-[var(--pull,0px)] motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out group-data-[pulling]:transition-none">
        {children === undefined && items !== undefined && items.length === 0 ? (
          <span className="block py-3 text-xs text-muted-foreground">
            Нет файлов
          </span>
        ) : (
          list
        )}
      </div>
      <output className="text-[11px] text-muted-foreground">
        {error
          ? "Попробуйте ещё раз"
          : busy
            ? "Обновление…"
            : armed
              ? "Отпустите для обновления"
              : count > 0
                ? "Версия " + (count + 1)
                : "Потяните вниз для синхронизации"}
      </output>
    </div>
  );
}
