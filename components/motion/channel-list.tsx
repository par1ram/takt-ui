"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Hash, Layers2, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

export type ChatChannel = {
  id: string;
  name: string;
  kind: "channel" | "direct";
  topic?: string;
};

export const studioChannels: ChatChannel[] = [
  {
    id: "studio",
    name: "дизайн-студия",
    kind: "channel",
    topic: "Разборы интерфейсов и прототипы курса",
  },
  {
    id: "code",
    name: "ревью-кода",
    kind: "channel",
    topic: "Вопросы по реализации и обратная связь",
  },
  { id: "maya", name: "Майя Ли", kind: "direct", topic: "Наставник курса" },
];

const channelKinds: Array<ChatChannel["kind"]> = ["channel", "direct"];

function groupTitle(kind: ChatChannel["kind"]): string {
  switch (kind) {
    case "channel":
      return "Каналы";
    case "direct":
      return "Личные сообщения";
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

function ChannelGlyph({ kind }: { kind: ChatChannel["kind"] }) {
  switch (kind) {
    case "channel":
      return <Hash size={14} aria-hidden className="shrink-0" />;
    case "direct":
      return <UserRound size={14} aria-hidden className="shrink-0" />;
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

function isPromise(value: unknown): value is Promise<unknown> {
  if (typeof value !== "object" || value === null || !("then" in value)) return false;
  return typeof value.then === "function";
}

type IndicatorBox = { x: number; y: number; width: number; height: number };

export function ChannelList({
  channels = studioChannels,
  value: valueProp,
  onSelect,
  workspace = "Design Lab",
  className,
}: {
  className?: string;
  channels?: ChatChannel[];
  value?: string;
  onSelect?: (id: string) => void | Promise<void>;
  workspace?: string;
}) {
  const listKey = channels.map((channel) => channel.id).join("\0");
  const [scope, setScope] = useState(listKey);
  const [internal, setInternal] = useState(channels[0]?.id);
  const [pending, setPending] = useState(false);
  const [frame, setFrame] = useState<IndicatorBox | null>(null);
  const retained = channels.some((channel) => channel.id === internal)
    ? internal
    : channels[0]?.id;
  const switching = scope !== listKey;
  if (switching) {
    setScope(listKey);
    setInternal(retained);
  }
  const stored = switching ? retained : internal;
  const value = valueProp ?? stored;
  const known = new Set(channels.map((channel) => channel.id));
  const activeId = value !== undefined && known.has(value) ? value : undefined;
  const navRef = useRef<HTMLElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);
  const focusInside = useRef(false);
  const itemRefs = useRef(new Map<string, HTMLElement>());
  const baseId = useId();
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    function remember() {
      focusInside.current = true;
    }
    nav.addEventListener("focusin", remember);
    return () => nav.removeEventListener("focusin", remember);
  }, []);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav || !focusInside.current) return;
    const active = document.activeElement;
    const inside = active instanceof Node && nav.contains(active);
    if (channels.length === 0) {
      if (!inside) fallbackRef.current?.focus();
      return;
    }
    if (inside && active !== fallbackRef.current) return;
    nav.querySelector<HTMLElement>("[aria-current='true']")?.focus();
  }, [listKey, channels.length]);
  useLayoutEffect(() => {
    const nav = navRef.current;
    const item = activeId ? itemRefs.current.get(activeId) : undefined;
    if (!nav || !item) {
      setFrame((current) => (current === null ? current : null));
      return;
    }
    const place = () => {
      const navBox = nav.getBoundingClientRect();
      const box = item.getBoundingClientRect();
      const next = {
        x: box.left - navBox.left,
        y: box.top - navBox.top,
        width: box.width,
        height: box.height,
      };
      setFrame((current) =>
        current &&
        current.x === next.x &&
        current.y === next.y &&
        current.width === next.width &&
        current.height === next.height
          ? current
          : next,
      );
    };
    place();
    if (typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(place);
    observer.observe(nav);
    observer.observe(item);
    return () => observer.disconnect();
  }, [activeId, listKey]);
  async function select(id: string) {
    if (pending) return;
    let result: void | Promise<unknown>;
    try {
      result = onSelect?.(id);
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
    if (valueProp === undefined) setInternal(id);
  }
  return (
    <nav
      ref={navRef}
      aria-label="Диалоги курса"
      className={cn(
        "relative w-full max-w-64 rounded-2xl border bg-sidebar p-3 text-left text-sidebar-foreground",
        className,
      )}
    >
      {frame ? (
        <span
          aria-hidden
          data-indicator
          className="pointer-events-none absolute top-0 left-0 z-0 rounded-lg border border-primary/15 bg-primary/10 motion-safe:transition-transform motion-safe:duration-200 motion-reduce:transition-none"
          style={{
            width: frame.width,
            height: frame.height,
            transform: "translate(" + frame.x + "px, " + frame.y + "px)",
          }}
        />
      ) : null}
      <div className="relative z-10 mb-4 flex items-center gap-2.5 border-b px-1 pb-3">
        <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Layers2 size={18} aria-hidden />
        </span>
        <div
          ref={fallbackRef}
          tabIndex={channels.length === 0 ? 0 : undefined}
          role={channels.length === 0 ? "status" : undefined}
          className="min-w-0"
        >
          <strong className="block text-sm tracking-tight">{workspace}</strong>
          <span className="block text-[11px] leading-tight text-muted-foreground">
            Пространство курса
          </span>
        </div>
      </div>
      {channelKinds.map((kind) => {
        const group = channels.filter((channel) => channel.kind === kind);
        const headingId = baseId + "-" + kind;
        return group.length === 0 ? null : (
          <div
            key={kind}
            role="group"
            aria-labelledby={headingId}
            className="relative z-10 mb-3 last:mb-0"
          >
            <p
              id={headingId}
              className="mb-1 px-2 text-[11px] font-semibold text-muted-foreground"
            >
              {groupTitle(kind)}
            </p>
            {group.map((channel) => {
              const active = activeId === channel.id;
              const topic = channel.topic?.trim();
              return (
                <div
                  key={channel.id}
                  ref={(node) => {
                    if (node) itemRefs.current.set(channel.id, node);
                    else itemRefs.current.delete(channel.id);
                  }}
                  className="relative isolate"
                >
                  <button
                    type="button"
                    aria-current={active ? "true" : undefined}
                    aria-disabled={pending ? true : undefined}
                    onClick={() => {
                      void select(channel.id);
                    }}
                    className="absolute inset-0 z-10 rounded-lg outline-offset-1 hover:bg-muted focus-visible:outline focus-visible:outline-2"
                  >
                    <span className="sr-only">{channel.name}</span>
                  </button>
                  <div className="pointer-events-none flex min-h-9 items-center gap-2 px-2 py-1.5 text-left text-sm">
                    <ChannelGlyph kind={kind} />
                    <span className="min-w-0 flex-1">
                      <span aria-hidden className="block truncate">
                        {channel.name}
                      </span>
                      {topic ? (
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {topic}
                        </span>
                      ) : null}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}
