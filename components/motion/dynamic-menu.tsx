"use client";
import { useActionFocus } from "@/lib/takt-focus";
import { cn } from "@/lib/utils";
import {
  panel as surfacePanel,
  secondary as surfaceSecondary,
} from "@/lib/takt-surface";

import { useLayoutEffect, useRef, useState } from "react";
import { Menu, ChevronRight } from "lucide-react";

type MenuView = "closed" | "root" | "more";

function formatKeys(formats: string[]) {
  const seen = new Map<string, number>();
  return formats.map((label) => {
    const count = seen.get(label) ?? 0;
    seen.set(label, count + 1);
    return count === 0 ? label : label + "\0" + count;
  });
}

export function DynamicMenu({
  className,
  formats = ["PDF", "SVG"],
  value,
  view,
  onChoose,
  onViewChange,
}: {
  className?: string;
  formats?: string[];
  value?: string;
  view?: MenuView;
  onChoose?: (format: string) => void;
  onViewChange?: (view: MenuView) => void;
}) {
  const { root, focusAfterRender } = useActionFocus<HTMLDivElement>();
  const held = useRef(false);
  const formatKey = formats.join("\0");
  const keys = formatKeys(formats);
  const [internalView, setInternalView] = useState<MenuView>("closed");
  const [internalChoice, setInternalChoice] = useState("");
  const [trackedFormats, setTrackedFormats] = useState(formatKey);
  if (formatKey !== trackedFormats) {
    setTrackedFormats(formatKey);
    if (internalChoice && !formats.includes(internalChoice)) setInternalChoice("");
  }
  const current = view ?? internalView;
  const choice = value ?? internalChoice;
  function move(next: MenuView) {
    if (view === undefined) setInternalView(next);
    onViewChange?.(next);
  }
  useLayoutEffect(() => {
    const scope = root.current;
    if (!scope || !held.current) return;
    if (scope.contains(document.activeElement)) return;
    const fallback = scope.querySelector<HTMLElement>(
      "[data-back], [role='status'], [aria-expanded]",
    );
    fallback?.focus();
  }, [formatKey, current, root]);
  return (
    <div
      ref={root}
      onFocus={() => {
        held.current = true;
      }}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || event.currentTarget.contains(next)) return;
        held.current = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || current === "closed") return;
        event.preventDefault();
        event.stopPropagation();
        focusAfterRender(
          current === "more" ? "[data-export]" : "[aria-expanded]",
        );
        move(current === "more" ? "root" : "closed");
      }}
      className={cn(
        surfacePanel +
          " grid max-w-full gap-1.5 " +
          (current === "more" ? "w-60" : "w-44"),
        className,
      )}
    >
      <button
        type="button"
        className={surfaceSecondary}
        aria-expanded={current !== "closed"}
        onClick={() => move(current === "closed" ? "root" : "closed")}
      >
        <Menu size={15} />
        {choice || "Меню"}
      </button>
      {current === "root" ? (
        <button
          type="button"
          className={surfaceSecondary}
          data-export
          onClick={() => {
            focusAfterRender("[data-back]");
            move("more");
          }}
        >
          Экспорт <ChevronRight size={14} />
        </button>
      ) : null}
      {current === "more" ? (
        <div className="flex flex-wrap gap-2 motion-safe:animate-in motion-safe:slide-in-from-right-2">
          <button
            type="button"
            className={surfaceSecondary}
            data-back
            onClick={() => {
              focusAfterRender("[data-export]");
              move("root");
            }}
          >
            Назад
          </button>
          {formats.length === 0 ? (
            <p
              tabIndex={0}
              role="status"
              className="px-2 py-1 text-sm text-muted-foreground"
            >
              Нет пунктов
            </p>
          ) : (
            formats.map((format, index) => (
              <button
                type="button"
                key={keys[index]}
                className={surfaceSecondary}
                onClick={() => {
                  focusAfterRender("[aria-expanded]");
                  if (value === undefined) setInternalChoice(format);
                  onChoose?.(format);
                  move("closed");
                }}
              >
                {format}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
