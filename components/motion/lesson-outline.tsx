"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BookOpen, Check, ChevronRight, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel, secondary } from "@/lib/takt-surface";

type Lesson = {
  id: string;
  title: string;
  complete?: boolean;
  href?: string;
  excerpt?: string;
};

const lessons: Lesson[] = [
  {
    id: "01",
    title: "Символы и классы",
    complete: true,
    excerpt: "Класс [0-9] совпадает с одной цифрой.",
  },
  {
    id: "02",
    title: "Повторения в шаблоне",
    excerpt:
      "Добавьте + после класса, чтобы принять несколько символов подряд.",
  },
  {
    id: "03",
    title: "Границы строки",
    excerpt: "Якоря ^ и $ задают начало и конец строки.",
  },
];

function listedLessons(items: Lesson[]) {
  const seen = new Set<string>();
  const next: Lesson[] = [];
  for (const item of items) {
    if (item.id.length === 0 || seen.has(item.id)) continue;
    seen.add(item.id);
    next.push(item);
  }
  return next;
}

function lessonKey(items: Lesson[]) {
  return items
    .map(
      (item) =>
        item.id +
        "\0" +
        item.title +
        "\0" +
        (item.href ?? "") +
        "\0" +
        (item.excerpt ?? "") +
        "\0" +
        (item.complete ? "1" : "0"),
    )
    .join("\n");
}

export function LessonOutline({
  title = "Регулярные выражения",
  items = lessons,
  currentId,
  defaultCurrentId = "",
  onCurrentChange,
  onResume,
  className,
}: {
  title?: string;
  items?: Lesson[];
  currentId?: string;
  defaultCurrentId?: string;
  onCurrentChange?: (id: string) => void;
  onResume?: (id: string) => void;
  className?: string;
}) {
  const listed = listedLessons(items);
  const listKey = lessonKey(listed);
  const [seen, setSeen] = useState(listKey);
  const [uncontrolledId, setUncontrolledId] = useState(defaultCurrentId);
  const [opened, setOpened] = useState<string | undefined>(undefined);
  if (seen !== listKey) {
    setSeen(listKey);
    setUncontrolledId(defaultCurrentId);
    setOpened(undefined);
  }
  const selected = currentId ?? uncontrolledId;
  const current =
    listed.find((item) => item.id === selected) ??
    listed.find((item) => !item.complete) ??
    listed[0];
  const completed = listed.filter((item) => item.complete).length;
  const showExcerpt = Boolean(
    current?.excerpt && (opened === current.id || current.href),
  );
  const heading = title.trim();
  const titleId = useId();
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const hadItems = useRef(false);
  useEffect(() => {
    if (listed.length === 0 && hadItems.current) {
      emptyRef.current?.focus({ preventScroll: true });
    }
    hadItems.current = listed.length > 0;
  }, [listed.length]);
  function choose(id: string) {
    if (currentId === undefined) setUncontrolledId(id);
    setOpened(undefined);
    onCurrentChange?.(id);
  }
  function resume() {
    if (!current) return;
    setOpened(current.id);
    onResume?.(current.id);
  }
  return (
    <nav
      aria-labelledby={heading.length > 0 ? titleId : undefined}
      aria-label={heading.length > 0 ? undefined : "Программа курса"}
      className={cn(panel, "grid w-72 max-w-full gap-3", className)}
    >
      <div className="flex items-center justify-between">
        <BookOpen aria-hidden size={17} />
        <span className="font-mono text-xs text-muted-foreground">
          {completed} / {listed.length}
        </span>
      </div>
      {heading.length > 0 ? (
        <strong id={titleId} className="text-lg leading-tight tracking-tight">
          {heading}
        </strong>
      ) : null}
      {listed.length === 0 ? (
        <p
          ref={emptyRef}
          tabIndex={0}
          role="status"
          className="text-xs text-muted-foreground outline-none"
        >
          Нет данных
        </p>
      ) : (
        <ol>
          {listed.map((item, i) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => choose(item.id)}
                aria-current={current?.id === item.id ? "step" : undefined}
                className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-start text-xs aria-[current=step]:bg-muted motion-safe:transition-colors"
              >
                <span className="grid size-5 shrink-0 place-items-center rounded-full border font-mono text-[10px]">
                  {item.complete ? <Check aria-hidden size={11} /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">{item.title}</span>
                {item.complete || current?.id === item.id ? (
                  <span className="ml-auto flex shrink-0 items-center gap-1">
                    {item.complete ? (
                      <span className="text-[10px] font-medium text-muted-foreground">
                        Завершено
                      </span>
                    ) : null}
                    {current?.id === item.id ? (
                      <ChevronRight
                        aria-hidden
                        size={13}
                        className="text-primary motion-safe:animate-in motion-safe:slide-in-from-left-1"
                      />
                    ) : null}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ol>
      )}
      {current ? (
        current.href ? (
          <a href={current.href} onClick={resume} className={secondary}>
            Открыть урок
          </a>
        ) : (
          <button type="button" className={secondary} onClick={resume}>
            <Play aria-hidden size={12} />
            Открыть урок
          </button>
        )
      ) : null}
      {showExcerpt && current ? (
        <div
          role="status"
          className="rounded-lg bg-muted p-3 text-xs leading-relaxed motion-safe:animate-in motion-safe:slide-in-from-top-1"
        >
          <strong>{current.title}</strong>
          <p className="mt-1">{current.excerpt}</p>
        </div>
      ) : null}
    </nav>
  );
}
