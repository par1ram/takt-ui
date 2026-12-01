"use client";

import { useEffect, useId, useRef, useState } from "react";
import { BookOpen, CornerUpLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export function LessonCitation({
  title = "Повторения в шаблоне",
  locator = "§ 2.3",
  excerpt = "Квантификатор + повторяет предыдущий элемент один или несколько раз. Например, [a-z]+ совпадает с целым словом из строчных латинских букв.",
  href,
  linkLabel = "Открыть урок",
  returnLabel = "Вернуться",
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onReturn,
  className,
}: {
  title?: string;
  locator?: string;
  excerpt?: string;
  href?: string;
  linkLabel?: string;
  returnLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onReturn?: () => void;
  className?: string;
}) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const quote = useRef<HTMLQuoteElement>(null);
  const blank = useRef<HTMLParagraphElement>(null);
  const sawOpen = useRef(false);
  const open = openProp ?? uncontrolled;
  const titleText = title.trim();
  const locatorText = locator.trim();
  const excerptText = excerpt.trim();
  const named = titleText.length > 0 || locatorText.length > 0;
  function setOpen(next: boolean) {
    if (openProp === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  }
  useEffect(() => {
    if (!sawOpen.current) {
      sawOpen.current = true;
      return;
    }
    if (!open) return;
    (quote.current ?? blank.current)?.focus({ preventScroll: true });
  }, [open]);
  if (!named) {
    return (
      <p
        tabIndex={0}
        role="status"
        className={cn(
          "w-64 max-w-full text-sm text-muted-foreground outline-none",
          className,
        )}
      >
        {excerptText.length > 0 ? excerptText : "Нет данных"}
      </p>
    );
  }
  return (
    <div className={cn("w-64 max-w-full text-sm", className)}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="inline-flex max-w-full items-center gap-2 rounded-lg border bg-card px-3 py-2 text-start font-medium text-card-foreground shadow-sm"
      >
        <BookOpen aria-hidden size={15} className="shrink-0 text-primary" />
        {titleText.length > 0 ? <span>{titleText}</span> : null}
        {locatorText.length > 0 ? (
          <small className="whitespace-nowrap font-mono text-muted-foreground">
            {locatorText}
          </small>
        ) : null}
      </button>
      <div
        id={id}
        hidden={!open}
        className="mt-2 rounded-xl border bg-card p-3 text-card-foreground motion-safe:animate-in motion-safe:slide-in-from-top-1"
      >
        {excerptText.length > 0 ? (
          <blockquote
            ref={quote}
            tabIndex={-1}
            className="text-sm leading-relaxed outline-none"
          >
            {excerptText}
          </blockquote>
        ) : (
          <p
            ref={blank}
            tabIndex={-1}
            role="status"
            className="text-sm text-muted-foreground outline-none"
          >
            Нет данных
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
          {href ? (
            <a className="underline underline-offset-2" href={href}>
              {linkLabel}
            </a>
          ) : null}
          <button
            type="button"
            className="inline-flex items-center gap-1 font-medium text-primary"
            onClick={() => {
              setOpen(false);
              button.current?.focus({ preventScroll: true });
              onReturn?.();
            }}
          >
            <CornerUpLeft aria-hidden size={13} />
            {returnLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
