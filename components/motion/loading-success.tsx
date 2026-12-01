"use client";
import { cn } from "@/lib/utils";
import { action as surfaceAction } from "@/lib/takt-surface";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Check, Play } from "lucide-react";

type Status = "idle" | "busy" | "ok" | "error";

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(() => resolve(), ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

function statusLabel(status: Status) {
  switch (status) {
    case "idle":
      return "Запустить";
    case "busy":
      return "Выполняется";
    case "ok":
      return "Готово";
    case "error":
      return "Повторить";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

export function LoadingSuccess({
  className,
  disabled = false,
  onRun,
}: {
  className?: string;
  disabled?: boolean;
  onRun?: (signal: AbortSignal) => void | Promise<void>;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const active = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
      active.current = null;
    },
    [],
  );
  async function run() {
    if (disabled) return;
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setStatus("busy");
    try {
      await (onRun
        ? onRun(controller.signal)
        : wait(650, controller.signal));
      if (controller.signal.aborted || active.current !== controller) return;
      setStatus("ok");
    } catch {
      if (controller.signal.aborted || active.current !== controller) return;
      setStatus("error");
    } finally {
      if (active.current === controller) active.current = null;
    }
  }
  return (
    <button
      type="button"
      className={cn(
        surfaceAction +
          " min-w-36 motion-safe:transition-[background-color,transform] motion-safe:duration-300 " +
          (status === "ok" ? "bg-emerald-700! text-white!" : ""),
        className,
      )}
      aria-busy={status === "busy"}
      disabled={disabled || status === "busy"}
      onClick={() => {
        void run();
      }}
    >
      {status === "busy" ? (
        <span className="motion-safe:animate-spin">
          <LoaderCircle aria-hidden size={16} />
        </span>
      ) : status === "ok" ? (
        <Check aria-hidden size={16} />
      ) : (
        <Play aria-hidden size={16} />
      )}
      <span aria-live="polite">{statusLabel(status)}</span>
    </button>
  );
}
