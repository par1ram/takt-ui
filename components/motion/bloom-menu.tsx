"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Plus,
  Music2,
  Image as Picture,
  Type,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const defaults = [
  { label: "Фото", icon: Picture },
  { label: "Звук", icon: Music2 },
  { label: "Текст", icon: Type },
];

type MenuMove = "next" | "previous" | "first" | "last";

function menuMove(key: string): MenuMove | null {
  switch (key) {
    case "ArrowDown":
    case "ArrowRight":
      return "next";
    case "ArrowUp":
    case "ArrowLeft":
      return "previous";
    case "Home":
      return "first";
    case "End":
      return "last";
    default:
      return null;
  }
}

function isPromise(value: unknown): value is Promise<unknown> {
  if (typeof value !== "object" || value === null || !("then" in value)) return false;
  return typeof value.then === "function";
}

export function BloomMenu({
  className,
  actions = defaults,
  open: valueProp,
  defaultOpen = false,
  onOpenChange,
  onSelect,
}: {
  className?: string;
  actions?: { label: string; icon: LucideIcon }[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (label: string) => void | Promise<void>;
}) {
  const actionsKey = actions.map((action) => action.label).join("\0");
  const [scope, setScope] = useState(actionsKey);
  const [internal, setInternal] = useState(defaultOpen);
  const [hovered, setHovered] = useState("");
  const [last, setLast] = useState("");
  const [pending, setPending] = useState(false);
  if (scope !== actionsKey) {
    setScope(actionsKey);
    setHovered((current) =>
      actions.some((action) => action.label === current) ? current : "",
    );
  }
  const open = valueProp ?? internal;
  const rootRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const focusRequest = useRef<number | null>(null);
  const focusInside = useRef(false);
  const menuId = useId();
  const reduced = useReducedMotion() === true;
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    function remember() {
      focusInside.current = true;
    }
    root.addEventListener("focusin", remember);
    return () => root.removeEventListener("focusin", remember);
  }, []);
  useEffect(() => {
    if (!open) return;
    const index = focusRequest.current;
    focusRequest.current = null;
    if (actions.length === 0) {
      if (focusInside.current && document.activeElement !== trigger.current) {
        trigger.current?.focus({ preventScroll: true });
      }
      return;
    }
    if (index !== null) {
      itemRefs.current[index]?.focus({ preventScroll: true });
      return;
    }
    if (!focusInside.current) return;
    const active = document.activeElement;
    const known = itemRefs.current.some((node) => node === active);
    if (known || active === trigger.current) return;
    itemRefs.current[0]?.focus({ preventScroll: true });
  }, [open, actionsKey, actions.length]);
  function setOpen(next: boolean) {
    if (valueProp === undefined) setInternal(next);
    onOpenChange?.(next);
  }
  function focusAt(index: number) {
    const count = actions.length;
    if (count === 0) return;
    const next = Math.min(count - 1, Math.max(0, index));
    itemRefs.current[next]?.focus({ preventScroll: true });
    setHovered(actions[next]?.label ?? "");
  }
  function openAt(index: number) {
    const count = actions.length;
    if (count === 0) {
      setOpen(true);
      return;
    }
    const next = Math.min(count - 1, Math.max(0, index));
    focusRequest.current = next;
    setHovered(actions[next]?.label ?? "");
    setOpen(true);
  }
  async function choose(label: string) {
    if (pending) return;
    let result: void | Promise<unknown>;
    try {
      result = onSelect?.(label);
    } catch {
      return;
    }
    if (isPromise(result)) {
      setPending(true);
      try {
        await result;
      } catch {
        return;
      } finally {
        setPending(false);
      }
    }
    setLast(label);
    setHovered("");
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      if (!open) return;
      event.preventDefault();
      setOpen(false);
      setHovered("");
      trigger.current?.focus({ preventScroll: true });
      return;
    }
    if (event.key === "Tab") {
      if (!open) return;
      setOpen(false);
      setHovered("");
      return;
    }
    const move = menuMove(event.key);
    if (!move) return;
    if (actions.length === 0) {
      event.preventDefault();
      if (!open) setOpen(true);
      trigger.current?.focus({ preventScroll: true });
      return;
    }
    event.preventDefault();
    if (!open) {
      openAt(move === "previous" || move === "last" ? actions.length - 1 : 0);
      return;
    }
    const current = itemRefs.current.findIndex(
      (node) => node === document.activeElement,
    );
    switch (move) {
      case "first":
        focusAt(0);
        return;
      case "last":
        focusAt(actions.length - 1);
        return;
      case "next":
        focusAt(current < 0 ? 0 : (current + 1) % actions.length);
        return;
      case "previous":
        focusAt(
          current < 0
            ? actions.length - 1
            : (current - 1 + actions.length) % actions.length,
        );
        return;
      default: {
        const _exhaustive: never = move;
        return _exhaustive;
      }
    }
  }
  const caption = open ? hovered : last;
  const status = caption.length > 0 ? caption : actions.length === 0 ? "Действия" : "";
  return (
    <div
      ref={rootRef}
      className={cn(
        "relative grid h-32 w-48 place-items-center pt-9",
        className,
      )}
      onKeyDown={onKeyDown}
    >
      <motion.button
        type="button"
        ref={trigger}
        aria-label="Действия"
        aria-haspopup="menu"
        aria-controls={menuId}
        aria-expanded={open}
        aria-disabled={pending ? true : undefined}
        onClick={() => {
          if (pending) return;
          if (open) {
            setHovered("");
            setOpen(false);
            return;
          }
          openAt(0);
        }}
        className="grid size-12 cursor-pointer place-items-center rounded-full border border-white/10 bg-[linear-gradient(150deg,#51635b,#222a26)] text-white shadow-[inset_0_1px_1px_#fffa,0_6px_15px_-5px_#0007] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        animate={{ rotate: open ? 45 : 0 }}
        transition={{ duration: reduced ? 0 : 0.2 }}
      >
        <Plus size={22} />
      </motion.button>
      <div
        id={menuId}
        role="group"
        aria-label="Действия"
        aria-hidden={open ? undefined : true}
      >
        <AnimatePresence>
          {open
            ? actions.map(({ label, icon: Icon }, i) => {
                const angle =
                  actions.length === 1
                    ? Math.PI / 2
                    : Math.PI * (0.14 + (0.72 * i) / (actions.length - 1));
                return (
                  <motion.button
                    key={label}
                    type="button"
                    ref={(node) => {
                      itemRefs.current[i] = node;
                    }}
                    tabIndex={-1}
                    aria-label={label}
                    title={label}
                    aria-disabled={pending ? true : undefined}
                    onFocus={() => setHovered(label)}
                    onPointerEnter={() => setHovered(label)}
                    onPointerLeave={() => setHovered("")}
                    className="absolute top-[calc(50%_-_2px)] left-[calc(50%_-_18px)] grid size-9 cursor-pointer place-items-center rounded-full border border-foreground/10 bg-card text-card-foreground shadow-[0_3px_6px_#0002] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    initial={reduced ? false : { opacity: 0, scale: 0.65 }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      x: Math.cos(angle) * 65,
                      y: -Math.sin(angle) * 53,
                    }}
                    exit={
                      reduced
                        ? { opacity: 1, x: 0, y: 0 }
                        : { opacity: 0, x: 0, y: 0, scale: 0.7 }
                    }
                    transition={
                      reduced
                        ? { duration: 0 }
                        : {
                            type: "spring",
                            stiffness: 230,
                            damping: 15,
                            delay: i * 0.025,
                          }
                    }
                    onClick={() => {
                      void choose(label);
                    }}
                  >
                    <Icon size={16} />
                  </motion.button>
                );
              })
            : null}
        </AnimatePresence>
      </div>
      <span
        aria-live="polite"
        className="absolute -bottom-2 text-xs font-medium text-foreground"
      >
        {status}
      </span>
    </div>
  );
}
