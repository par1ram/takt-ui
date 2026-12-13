"use client";

import { memo, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, MessageCircle, UserPlus } from "lucide-react";
import { teamPortraits } from "@/lib/takt-art-team";
import { panel, secondary } from "@/lib/takt-surface";
import { cn } from "@/lib/utils";

const countFormats = new Map<string, Intl.NumberFormat>();
const followSpring = { type: "spring", stiffness: 300, damping: 22 } as const;
const instant = { duration: 0 } as const;
const portraitEase = { duration: 0.4 } as const;
const followedPulse = [1, 1.12, 1];
const pulse = { scale: followedPulse };
const still = { scale: 1 };
const settled = { y: 0, opacity: 1 };

type DraftStatus = "idle" | "sending" | "sent" | "error";

function formatCount(value: number, locale: string) {
  let format = countFormats.get(locale);
  if (!format) {
    format = new Intl.NumberFormat(locale);
    countFormats.set(locale, format);
  }
  return format.format(value);
}

function draftStatusText(status: DraftStatus) {
  switch (status) {
    case "idle":
      return "";
    case "sending":
      return "Отправка…";
    case "sent":
      return "Отправлено";
    case "error":
      return "Не отправилось. Попробуйте ещё раз.";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
}

const CountRoll = memo(function CountRoll({
  idle,
  active,
  following,
  reduced,
}: {
  idle: string;
  active: string;
  following: boolean;
  reduced: boolean;
}) {
  const shown = following ? active : idle;
  if (idle.length !== active.length) {
    return <span className="tabular-nums">{shown}</span>;
  }
  return (
    <span className="inline-flex tabular-nums">
      <span className="sr-only">{shown}</span>
      <span aria-hidden className="inline-flex">
        {Array.from(idle, (digit, index) =>
          digit === active[index] ? (
            <span key={index}>{digit}</span>
          ) : (
            <span key={index} className="inline-block h-5 overflow-hidden">
              <motion.span
                initial={false}
                animate={{ y: following ? "-50%" : "0%" }}
                transition={
                  reduced
                    ? instant
                    : {
                        type: "spring",
                        stiffness: 260,
                        damping: 22,
                        delay: (idle.length - 1 - index) * 0.06,
                      }
                }
                className="grid"
              >
                <span>{digit}</span>
                <span>{active[index]}</span>
              </motion.span>
            </span>
          ),
        )}
      </span>
    </span>
  );
});

export function ProfileCard({
  className,
  name = "Алиса Ли",
  role = "Дизайнер",
  avatar,
  followers = 12489,
  locale = "ru-RU",
  following,
  defaultFollowing = false,
  draft: draftProp,
  onDraftChange,
  onFollow,
  onMessage,
}: {
  className?: string;
  name?: string;
  role?: string;
  avatar?: string;
  followers?: number;
  locale?: string;
  following?: boolean;
  defaultFollowing?: boolean;
  draft?: string;
  onDraftChange?: (value: string) => void;
  onFollow?: (value: boolean) => void;
  onMessage?: (
    name: string,
    text: string,
    signal: AbortSignal,
  ) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(true);
  const [localFollowing, setLocalFollowing] = useState(defaultFollowing);
  const [writing, setWriting] = useState(false);
  const [internalDraft, setInternalDraft] = useState("");
  const [status, setStatus] = useState<DraftStatus>("idle");
  const sending = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const root = useRef<HTMLElement>(null);
  const followButton = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion() === true;
  const isFollowing = following ?? localFollowing;
  const draft = draftProp ?? internalDraft;
  const [seenPerson, setSeenPerson] = useState(name);
  const [seenFollow, setSeenFollow] = useState(isFollowing);
  if (seenPerson !== name) {
    setSeenPerson(name);
    setInternalDraft("");
    setWriting(false);
    setStatus("idle");
  }
  if (seenFollow !== isFollowing) {
    setSeenFollow(isFollowing);
    if (!isFollowing) {
      setWriting(false);
      setStatus("idle");
    }
  }
  const wasFollowing = useRef(isFollowing);
  const seenName = useRef(name);
  useEffect(() => {
    const lostFollow = wasFollowing.current && !isFollowing;
    wasFollowing.current = isFollowing;
    if (!lostFollow) return;
    abortRef.current?.abort();
    sending.current = false;
    const active = document.activeElement;
    const inside =
      active instanceof Node && root.current?.contains(active) === true;
    const dropped =
      active === null ||
      active === document.body ||
      active === document.documentElement ||
      (active instanceof Node && active.isConnected === false);
    if (dropped || inside) followButton.current?.focus();
  }, [isFollowing]);
  useEffect(() => {
    if (seenName.current === name) return;
    seenName.current = name;
    abortRef.current?.abort();
    sending.current = false;
  }, [name]);
  useEffect(() => () => abortRef.current?.abort(), []);
  const base = Number.isFinite(followers) ? Math.max(0, Math.trunc(followers)) : 0;
  const idle = formatCount(base, locale);
  const active = formatCount(base + 1, locale);
  const shown = isFollowing ? active : idle;
  const portrait = avatar || teamPortraits[0];
  const labelMotion = reduced ? instant : followSpring;

  function updateDraft(next: string) {
    if (draftProp === undefined) setInternalDraft(next);
    onDraftChange?.(next);
  }

  function toggleFollow() {
    const next = !isFollowing;
    if (following === undefined) setLocalFollowing(next);
    onFollow?.(next);
  }

  async function send() {
    const text = draft.trim();
    if (!text || sending.current) return;
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    sending.current = true;
    setStatus("sending");
    try {
      await onMessage?.(name, text, controller.signal);
      if (controller.signal.aborted) return;
      updateDraft("");
      setStatus("sent");
    } catch {
      if (controller.signal.aborted) return;
      setStatus("error");
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        sending.current = false;
      }
    }
  }

  return (
    <section ref={root} className={cn(panel, "w-[292px] max-w-full", className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center gap-3 rounded-xl text-left"
      >
        <motion.span
          aria-hidden
          initial={false}
          animate={isFollowing && !reduced ? pulse : still}
          transition={reduced ? instant : portraitEase}
          className="size-12 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-foreground/10"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- Portable React source accepts host-provided image URLs. */}
          <img loading="lazy" decoding="async"
            alt=""
            src={portrait}
            className="size-full object-cover grayscale"
          />
        </motion.span>
        <span className="grid min-w-0 flex-1">
          <strong className="truncate text-base tracking-tight">{name}</strong>
          <span className="truncate text-xs text-muted-foreground">{role}</span>
        </span>
        <span
          aria-hidden
          className={cn(
            "text-muted-foreground motion-safe:transition-transform",
            open ? "rotate-180" : "",
          )}
        >
          <ChevronDown size={15} />
        </span>
      </button>
      {open ? (
        <>
          <p className="my-3 flex items-baseline gap-1.5 text-xs text-muted-foreground">
            <span className="sr-only">
              {shown} подписчиков
            </span>
            <strong
              aria-hidden
              className="inline-flex text-sm leading-5 font-semibold text-foreground"
            >
              <CountRoll
                idle={idle}
                active={active}
                following={isFollowing}
                reduced={reduced}
              />
            </strong>
            <span aria-hidden>подписчиков</span>
          </p>
          <div
            className={cn(
              "grid h-10 gap-2",
              isFollowing ? "grid-cols-2" : "grid-cols-1",
            )}
          >
            <button
              ref={followButton}
              type="button"
              aria-pressed={isFollowing}
              onClick={toggleFollow}
              className={cn(
                "flex h-full w-full items-center justify-center overflow-hidden rounded-full text-xs font-semibold",
                isFollowing
                  ? "bg-muted text-foreground"
                  : "bg-primary text-primary-foreground",
              )}
            >
              <motion.span
                key={String(isFollowing)}
                initial={reduced ? false : { y: isFollowing ? 8 : -8, opacity: 0 }}
                animate={settled}
                transition={labelMotion}
                className="flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                {isFollowing ? <Check size={14} /> : <UserPlus size={14} />}
                {isFollowing ? "Вы подписаны" : "Подписаться"}
              </motion.span>
            </button>
            {isFollowing ? (
              <button
                type="button"
                onClick={() => {
                  setWriting(true);
                  setStatus("idle");
                }}
                className="flex h-full w-full items-center justify-center gap-1.5 rounded-full border text-xs font-semibold"
              >
                <MessageCircle size={14} /> Сообщение
              </button>
            ) : null}
          </div>
          {writing ? (
            <form
              className="mt-3 grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void send();
              }}
            >
              <label className="grid gap-1 text-xs text-muted-foreground">
                Черновик сообщения
                <input
                  autoFocus
                  value={draft}
                  disabled={status === "sending"}
                  onChange={(event) => {
                    updateDraft(event.target.value);
                    if (status === "error" || status === "sent") setStatus("idle");
                  }}
                  className="h-9 rounded-lg border bg-transparent px-2.5 text-sm text-foreground"
                />
              </label>
              <button
                type="submit"
                className={secondary}
                disabled={!draft.trim() || status === "sending"}
              >
                Отправить
              </button>
              {status === "idle" ? null : (
                <span role="status" className="text-xs text-muted-foreground">
                  {draftStatusText(status)}
                </span>
              )}
            </form>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
