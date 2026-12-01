// Ported from Kokonut UI (https://kokonutui.com/docs/buttons/undo-button).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { useRef, useState } from "react";
import { Undo2, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  panel as surfacePanel,
  secondary as surfaceSecondary,
} from "@/lib/takt-surface";

const defaultLabel = "Черновик";
const removedLabel = "Запись удалена";
const failedLabel = "Не удалось выполнить";

function isPromise(value: unknown): value is Promise<void> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof value.then === "function"
  );
}

function readable(text: string, fallback: string) {
  return text.trim() ? text : fallback;
}

export function UndoButton({
  className,
  label = defaultLabel,
  removed,
  onChange,
}: {
  className?: string;
  label?: string;
  removed?: boolean;
  onChange?: (removed: boolean) => void | Promise<void>;
}) {
  const [internal, setInternal] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const request = useRef(0);
  const gone = removed ?? internal;
  const caption = readable(label, defaultLabel);
  let status = caption;
  if (failed) status = failedLabel;
  else if (gone) status = removedLabel;
  function apply(next: boolean) {
    setFailed(false);
    setPending(false);
    if (removed === undefined) setInternal(next);
  }
  function toggle() {
    if (pending) return;
    const next = !gone;
    let result: void | Promise<void>;
    try {
      result = onChange?.(next);
    } catch {
      setFailed(true);
      return;
    }
    if (!isPromise(result)) {
      apply(next);
      return;
    }
    const current = request.current + 1;
    request.current = current;
    setPending(true);
    setFailed(false);
    void result.then(
      () => {
        if (request.current !== current) return;
        apply(next);
      },
      () => {
        if (request.current !== current) return;
        setPending(false);
        setFailed(true);
      },
    );
  }
  return (
    <div
      className={cn(
        surfacePanel + " flex min-w-56 items-center justify-between gap-3",
        className,
      )}
    >
      <span
        role="status"
        key={status}
        className={
          "text-sm motion-safe:animate-in motion-safe:slide-in-from-bottom-1 " +
          (gone && !failed ? "text-muted-foreground" : "font-medium")
        }
      >
        {status}
      </span>
      <button
        type="button"
        className={
          surfaceSecondary +
          (gone ? " bg-primary! text-primary-foreground!" : "")
        }
        disabled={pending}
        aria-busy={pending}
        onClick={toggle}
      >
        {gone ? (
          <>
            <Undo2 aria-hidden size={15} />
            Вернуть
          </>
        ) : (
          <>
            <Trash2 aria-hidden size={15} />
            Удалить
          </>
        )}
      </button>
    </div>
  );
}
