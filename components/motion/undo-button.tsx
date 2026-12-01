// Ported from Kokonut UI (https://kokonutui.com/docs/buttons/undo-button).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { useState } from "react";
import { Undo2, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  panel as surfacePanel,
  secondary as surfaceSecondary,
} from "@/lib/takt-surface";

export function UndoButton({
  className,
  label = "Черновик",
  removed,
  onChange,
}: {
  className?: string;
  label?: string;
  removed?: boolean;
  onChange?: (removed: boolean) => void;
}) {
  const [internal, setInternal] = useState(false);
  const gone = removed ?? internal;
  function toggle() {
    const next = !gone;
    if (removed === undefined) setInternal(next);
    onChange?.(next);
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
        key={String(gone)}
        className={
          "text-sm motion-safe:animate-in motion-safe:slide-in-from-bottom-1 " +
          (gone ? "text-muted-foreground" : "font-medium")
        }
      >
        {gone ? "Запись удалена" : label}
      </span>
      <button
        type="button"
        className={
          surfaceSecondary +
          (gone ? " bg-primary! text-primary-foreground!" : "")
        }
        onClick={toggle}
      >
        {gone ? (
          <>
            <Undo2 size={15} />
            Вернуть
          </>
        ) : (
          <>
            <Trash2 size={15} />
            Удалить
          </>
        )}
      </button>
    </div>
  );
}
