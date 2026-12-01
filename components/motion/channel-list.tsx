"use client";

import { cn } from "@/lib/utils";

import { Hash, Layers2, UserRound } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";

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

export function ChannelList({
  channels = studioChannels,
  value,
  onSelect,
  workspace = "Design Lab",
  className,
}: {
  className?: string;
  channels?: ChatChannel[];
  value?: string;
  onSelect?: (id: string) => void;
  workspace?: string;
}) {
  const [local, setLocal] = useState(channels[0]?.id);
  const indicator = useId();
  const baseId = useId();
  const reduce = useReducedMotion();
  const known = new Set(channels.map((channel) => channel.id));
  const requested = value ?? local;
  const activeId =
    requested !== undefined && known.has(requested) ? requested : undefined;
  return (
    <nav
      aria-label="Диалоги курса"
      className={cn(
        "w-full max-w-64 rounded-2xl border bg-sidebar p-3 text-left text-sidebar-foreground",
        className,
      )}
    >
      <div className="mb-4 flex items-center gap-2.5 border-b px-1 pb-3">
        <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
          <Layers2 size={18} aria-hidden />
        </span>
        <div>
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
            className="mb-3 last:mb-0"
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
              const nameId = baseId + "-" + channel.id + "-name";
              const topicId = baseId + "-" + channel.id + "-topic";
              return (
                <button
                  type="button"
                  key={channel.id}
                  aria-labelledby={nameId}
                  aria-describedby={topic ? topicId : undefined}
                  aria-current={active ? "true" : undefined}
                  onClick={() => {
                    if (value === undefined) setLocal(channel.id);
                    onSelect?.(channel.id);
                  }}
                  className="relative isolate flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-sm outline-offset-1 hover:bg-muted focus-visible:outline focus-visible:outline-2"
                >
                  {active ? (
                    <motion.span
                      layoutId={indicator}
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 420, damping: 37 }
                      }
                      className="absolute inset-0 -z-10 rounded-lg border border-primary/15 bg-primary/10"
                    />
                  ) : null}
                  <ChannelGlyph kind={kind} />
                  <span className="min-w-0 flex-1">
                    <span id={nameId} className="block truncate">
                      {channel.name}
                    </span>
                    {topic ? (
                      <span
                        id={topicId}
                        className="block truncate text-[11px] text-muted-foreground"
                      >
                        {topic}
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}
