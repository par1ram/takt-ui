"use client";
import { cn } from "@/lib/utils";
import { useId, useState, type ComponentType } from "react";
import { Bookmark, Pin, Star } from "lucide-react";

type MorphAction = {
  id: string;
  label: string;
  icon?: ComponentType<{ size?: number }>;
};

type MoveKey = "ArrowLeft" | "ArrowRight" | "Home" | "End";

const builtin: readonly MorphAction[] = [
  { id: "bookmark", label: "", icon: Bookmark },
  { id: "favorite", label: "В избранное", icon: Star },
  { id: "pin", label: "Закрепить", icon: Pin },
];

function moveKey(key: string): MoveKey | null {
  switch (key) {
    case "ArrowLeft":
    case "ArrowRight":
    case "Home":
    case "End":
      return key;
    default:
      return null;
  }
}

function nextIndex(key: MoveKey, index: number, count: number) {
  switch (key) {
    case "ArrowRight":
      return (index + 1) % count;
    case "ArrowLeft":
      return (index - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default: {
      const exhaustive: never = key;
      return exhaustive;
    }
  }
}

export function MorphTooltip({
  className,
  label = "В закладки",
  actions,
  pressed,
  onPressedChange,
  onClick,
  onAction,
}: {
  className?: string;
  label?: string;
  actions?: readonly MorphAction[];
  pressed?: readonly string[];
  onPressedChange?: (pressed: string[]) => void;
  onClick?: () => void;
  onAction?: (id: string) => void;
}) {
  const [active, setActive] = useState<number | null>(null);
  const [internalPressed, setInternalPressed] = useState<string[]>([]);
  const id = useId();
  const items =
    actions ??
    builtin.map((item, index) =>
      index === 0 ? { ...item, label } : item,
    );
  const itemsKey = items.map((item) => item.id).join("\0");
  const [seenItems, setSeenItems] = useState(itemsKey);
  if (seenItems !== itemsKey) {
    setSeenItems(itemsKey);
    setInternalPressed([]);
    setActive(null);
  }
  const selected = pressed ?? internalPressed;
  const current = active === null ? items[0] : items[active];
  function notify(actionId: string) {
    if (onAction) onAction(actionId);
    else if (actionId === "bookmark") onClick?.();
  }
  function toggle(actionId: string) {
    const next = selected.includes(actionId)
      ? selected.filter((value) => value !== actionId)
      : [...selected, actionId];
    if (pressed === undefined) setInternalPressed(next);
    onPressedChange?.(next);
    notify(actionId);
  }
  return (
    <div
      className={cn(
        "relative inline-flex items-center gap-1 rounded-xl border bg-card p-1.5 text-card-foreground shadow-sm",
        className,
      )}
      onPointerLeave={(event) => {
        const focused = [
          ...event.currentTarget.querySelectorAll("button"),
        ].findIndex((button) => button === document.activeElement);
        setActive(focused === -1 ? null : focused);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setActive(null);
          return;
        }
        const key = moveKey(event.key);
        if (!key) return;
        const currentTarget = event.target;
        if (!(currentTarget instanceof HTMLButtonElement)) return;
        const buttons = [
          ...event.currentTarget.querySelectorAll("button"),
        ];
        const index = buttons.indexOf(currentTarget);
        if (index < 0 || buttons.length === 0) return;
        event.preventDefault();
        const target = buttons[nextIndex(key, index, buttons.length)];
        target?.focus();
        setActive(buttons.indexOf(target));
      }}
    >
      {current ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-1.5 bottom-full mb-2 h-7"
        >
          <span
            className="absolute top-0 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out motion-reduce:transition-none"
            style={{
              width: items.length > 0 ? 100 / items.length + "%" : "100%",
              transform: "translateX(" + (active ?? 0) * 100 + "%)",
            }}
          >
            <span
              className={
                "absolute left-1/2 -translate-x-1/2 rounded-lg bg-primary px-2.5 py-1 text-xs whitespace-nowrap text-primary-foreground shadow-sm motion-safe:transition-opacity motion-reduce:transition-none " +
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
          aria-label={name || undefined}
          aria-pressed={selected.includes(key)}
          aria-describedby={active === i ? id : undefined}
          className="grid size-10 place-items-center rounded-xl hover:bg-muted focus-visible:bg-muted aria-pressed:bg-muted aria-pressed:[&>svg]:fill-current motion-safe:active:scale-90"
          onFocus={() => setActive(i)}
          onPointerEnter={() => setActive(i)}
          onClick={() => {
            setActive(i);
            toggle(key);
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
