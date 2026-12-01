"use client";
import { cn } from "@/lib/utils";
import { useId, useState, type ComponentType } from "react";
import { Bookmark, Pin, Star } from "lucide-react";

type MorphAction = {
  id: string;
  label: string;
  icon?: ComponentType<{ size?: number }>;
};

const builtin: readonly MorphAction[] = [
  { id: "bookmark", label: "", icon: Bookmark },
  { id: "favorite", label: "В избранное", icon: Star },
  { id: "pin", label: "Закрепить", icon: Pin },
];

export function MorphTooltip({
  className,
  label = "В закладки",
  actions,
  onClick,
  onAction,
}: {
  className?: string;
  label?: string;
  actions?: readonly MorphAction[];
  onClick?: () => void;
  onAction?: (id: string) => void;
}) {
  const [active, setActive] = useState<number | null>(null),
    [pressed, setPressed] = useState<string[]>([]);
  const id = useId();
  const items =
    actions ??
    builtin.map((item, index) =>
      index === 0 ? { ...item, label } : item,
    );
  function notify(actionId: string) {
    if (onAction) onAction(actionId);
    else if (actionId === "bookmark") onClick?.();
  }
  const current = active === null ? items[0] : items[active];
  return (
    <div
      className={cn(
        "relative inline-flex items-center gap-1 rounded-xl border bg-card p-1.5 text-card-foreground shadow-sm",
        className,
      )}
      onPointerLeave={(e) => {
        const focused = [
          ...e.currentTarget.querySelectorAll("button"),
        ].findIndex((button) => button === document.activeElement);
        setActive(focused === -1 ? null : focused);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setActive(null);
      }}
    >
      {current ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-1.5 bottom-full mb-2 h-7"
        >
          <span
            className="absolute top-0 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
            style={{
              width: items.length > 0 ? 100 / items.length + "%" : "100%",
              transform: "translateX(" + (active ?? 0) * 100 + "%)",
            }}
          >
            <span
              className={
                "absolute left-1/2 -translate-x-1/2 rounded-lg bg-primary px-2.5 py-1 text-xs whitespace-nowrap text-primary-foreground shadow-sm motion-safe:transition-opacity " +
                (active === null ? "opacity-0" : "opacity-100")
              }
            >
              {current.label}
            </span>
          </span>
        </span>
      ) : null}
      {items.map(({ id: key, label: name, icon: Icon }, i) => (
        <button
          key={key}
          type="button"
          aria-label={name}
          aria-pressed={pressed.includes(key)}
          aria-describedby={active === i ? id : undefined}
          className="grid size-10 place-items-center rounded-xl hover:bg-muted focus-visible:bg-muted aria-pressed:bg-muted aria-pressed:[&>svg]:fill-current motion-safe:active:scale-90"
          onFocus={() => setActive(i)}
          onPointerEnter={() => setActive(i)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setActive(null);
          }}
          onClick={() => {
            setActive(i);
            setPressed((list) =>
              list.includes(key)
                ? list.filter((value) => value !== key)
                : [...list, key],
            );
            notify(key);
          }}
        >
          {Icon ? <Icon size={17} /> : null}
        </button>
      ))}
      {active !== null && items[active] ? (
        <span id={id} role="tooltip" className="sr-only">
          {items[active].label}
        </span>
      ) : null}
    </div>
  );
}
