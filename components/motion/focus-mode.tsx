"use client";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CalendarDays, MessageCircle, Moon, Waves } from "lucide-react";

type Notice = {
  title: string;
  body: string;
  time: string;
  icon?: ReactNode;
};
const tones = [
  "bg-[#d1dcd7] text-[#4c6258]",
  "bg-[#b4d7ca] text-[#38574e]",
];
const inbox: Notice[] = [
  {
    title: "Мира",
    body: "Оставила комментарий",
    time: "сейчас",
    icon: <MessageCircle size={16} />,
  },
  {
    title: "Календарь",
    body: "Обзор макетов",
    time: "5 мин",
    icon: <CalendarDays size={16} />,
  },
];

function sessionSeconds(minutes: number) {
  if (!Number.isFinite(minutes) || minutes <= 0) return 0;
  return Math.round(minutes * 60);
}

function noticeKey(notice: Notice, index: number) {
  return notice.title + "\n" + notice.time + "\n" + notice.body + "\n" + index;
}

export function FocusMode({
  className,
  onChange,
  minutes = 25,
  notifications = inbox,
  active: activeProp,
  defaultActive = false,
}: {
  className?: string;
  onChange?: (active: boolean) => void;
  minutes?: number;
  notifications?: Notice[];
  active?: boolean;
  defaultActive?: boolean;
}) {
  const [internalOn, setInternalOn] = useState(
    () => (activeProp ?? defaultActive) && sessionSeconds(minutes) > 0,
  );
  const [deadline, setDeadline] = useState<number | null>(() => {
    if (!(activeProp ?? defaultActive)) return null;
    const seconds = sessionSeconds(minutes);
    return seconds > 0 ? Date.now() + seconds * 1000 : null;
  });
  const [remaining, setRemaining] = useState(() =>
    activeProp ?? defaultActive ? sessionSeconds(minutes) : 0,
  );
  const [seenActive, setSeenActive] = useState(activeProp);
  const [seenMinutes, setSeenMinutes] = useState(minutes);
  const [stopped, setStopped] = useState(0);
  const [clockKey, setClockKey] = useState(0);
  const notify = useRef(onChange);
  const active = activeProp ?? internalOn;
  if (seenMinutes !== minutes) {
    setSeenMinutes(minutes);
    if (active) {
      const seconds = sessionSeconds(minutes);
      setRemaining(seconds);
      setDeadline(null);
      if (seconds === 0) {
        if (activeProp === undefined) setInternalOn(false);
        setStopped((count) => count + 1);
      } else {
        setClockKey((key) => key + 1);
      }
    }
  }
  if (activeProp !== seenActive) {
    setSeenActive(activeProp);
    if (activeProp === true) {
      const seconds = sessionSeconds(minutes);
      setRemaining(seconds);
      setDeadline(null);
      if (seconds > 0) setClockKey((key) => key + 1);
    } else if (activeProp === false) {
      setDeadline(null);
      setRemaining(0);
    }
  }
  useEffect(() => {
    notify.current = onChange;
  });
  useEffect(() => {
    if (stopped === 0) return;
    notify.current?.(false);
  }, [stopped]);
  useEffect(() => {
    if (clockKey === 0) return;
    const seconds = sessionSeconds(minutes);
    if (seconds === 0) return;
    const timeout = window.setTimeout(() => {
      setDeadline(Date.now() + seconds * 1000);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [clockKey, minutes]);
  useEffect(() => {
    if (deadline === null) return;
    const update = () => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        setDeadline(null);
        setInternalOn(false);
        notify.current?.(false);
      }
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [deadline]);
  const clock =
    Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0");
  const total = sessionSeconds(minutes);
  const lit = total > 0 ? Math.ceil((24 * remaining) / total) : 0;
  function press() {
    if (active) {
      if (activeProp === undefined) {
        setInternalOn(false);
        setDeadline(null);
        setRemaining(0);
      }
      onChange?.(false);
      return;
    }
    const seconds = sessionSeconds(minutes);
    if (seconds === 0) {
      setRemaining(0);
      return;
    }
    if (activeProp === undefined) {
      setInternalOn(true);
      setRemaining(seconds);
      setDeadline(Date.now() + seconds * 1000);
    }
    onChange?.(true);
  }
  return (
    <div
      className={cn(
        "w-72 max-w-full rounded-2xl bg-[#1c2320] p-2 text-[#f8faf9] shadow-[inset_0_1px_0_#ffffff20,0_12px_25px_-10px_#171d1a66]",
        className,
      )}
    >
      {active ? (
        <div aria-hidden className="mx-3 my-2 flex h-1 gap-[2px]">
          {Array.from({ length: 24 }, (_, i) => (
            <span
              key={i}
              className={
                "flex-1 rounded-sm " +
                (i < lit ? "bg-[#d6dfdb]" : "bg-white/15")
              }
            />
          ))}
        </div>
      ) : null}
      <div className="relative min-h-[112px] overflow-hidden rounded-[18px]">
        <div
          aria-hidden={active}
          className={
            "grid gap-1.5 motion-safe:transition-[transform,opacity] duration-300 " +
            (active ? "-translate-y-5 scale-90 opacity-0" : "")
          }
        >
          {notifications.length === 0 ? (
            <p
              tabIndex={0}
              role="status"
              className="flex h-[53px] items-center rounded-2xl border border-white/5 bg-white/[.065] px-3 text-xs text-white/65"
            >
              Новых уведомлений нет
            </p>
          ) : (
            notifications.map((notice, i) => (
              <div
                key={noticeKey(notice, i)}
                className="flex h-[53px] items-center gap-2.5 rounded-2xl border border-white/5 bg-white/[.065] px-3"
              >
                <span
                  className={
                    "grid size-8 shrink-0 place-items-center rounded-xl " +
                    tones[i % tones.length]
                  }
                >
                  {notice.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block text-xs">{notice.title}</strong>
                  <span className="block truncate text-[11px] text-white/65">
                    {notice.body}
                  </span>
                </span>
                <small className="self-start pt-2 text-[9px] text-white/55">
                  {notice.time}
                </small>
              </div>
            ))
          )}
        </div>
        <div
          aria-hidden={!active}
          className={
            "pointer-events-none absolute inset-0 grid content-center justify-items-center gap-1 rounded-2xl bg-[radial-gradient(ellipse_at_50%_120%,#597468,transparent_75%)] motion-safe:transition-[opacity,transform] duration-300 " +
            (active ? "" : "translate-y-4 opacity-0")
          }
        >
          <Waves size={18} className="text-[#d7e0dc]" />
          <span
            role="timer"
            className="text-3xl font-medium tracking-tighter tabular-nums"
          >
            {clock}
          </span>
          <small className="text-[10px] text-white/65">До конца сессии</small>
        </div>
      </div>
      <button
        type="button"
        aria-pressed={active}
        className="mt-2 flex h-11 w-full items-center gap-2 rounded-[15px] bg-white/10 px-3 text-sm font-medium"
        onClick={press}
      >
        <Moon size={16} />
        Фокус
        <span
          className={
            "ml-auto flex h-5 w-9 items-center rounded-full p-[3px] transition-colors " +
            (active ? "bg-[#c0cec8]" : "bg-white/25")
          }
        >
          <i
            className={
              "size-[14px] rounded-full bg-white shadow motion-safe:transition-transform " +
              (active ? "translate-x-4" : "")
            }
          />
        </span>
      </button>
    </div>
  );
}
