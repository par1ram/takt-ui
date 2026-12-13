"use client";

import { useState } from "react";
import { Paperclip, Undo2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel } from "@/lib/takt-surface";
import { PromptBox } from "./prompt-box";
import { LessonCitation } from "./lesson-citation";

type Citation = Pick<
  React.ComponentProps<typeof LessonCitation>,
  "title" | "locator" | "excerpt" | "href"
>;
export type TutorAnswer = { text: string; citation?: Citation };
const defaultContext = ["lesson.md § 2.3", "pattern.regex"];
const suggestions = ["Почему тест упал?", "Как работает повторение?"];
const repetitionCitation: Citation = {
  title: "Повторения в шаблоне",
  locator: "§ 2.3",
  excerpt:
    "Квантификатор + повторяет предыдущий элемент один или несколько раз.",
};

function hasCitation(citation: Citation | undefined): citation is Citation {
  if (!citation) return false;
  return [citation.title, citation.locator, citation.excerpt, citation.href].some(
    (field) => typeof field === "string" && field.trim().length > 0,
  );
}

function visibleAnswer(result: TutorAnswer): TutorAnswer {
  if (!hasCitation(result.citation)) return { text: result.text };
  return result;
}

function demoAnswer(question: string, attached: string[]): TutorAnswer {
  if (attached.length > 0 && question !== suggestions[1]) {
    return {
      text: "Сравните UI-7 и UI-42. Сколько цифр допускает часть [0-9] вашего шаблона?",
    };
  }
  return {
    text: "Попробуйте сравнить шаблоны [0-9] и [0-9]+ на строке из двух цифр.",
    citation: repetitionCitation,
  };
}

export function AskTutor({
  context = defaultContext,
  onAsk,
  onReturn,
  className,
}: {
  context?: string[];
  onAsk?: (
    question: string,
    context: string[],
    signal: AbortSignal,
  ) => Promise<TutorAnswer>;
  onReturn?: () => void;
  className?: string;
}) {
  const contextKey = JSON.stringify(context);
  const [scope, setScope] = useState(contextKey);
  const [removed, setRemoved] = useState<string[]>([]);
  const [stored, setStored] = useState<{ key: string; value: TutorAnswer } | null>(
    null,
  );
  const switching = scope !== contextKey;
  if (switching) {
    setScope(contextKey);
    setRemoved([]);
    setStored(null);
  }
  const answer =
    switching || stored?.key !== contextKey ? null : stored.value;
  const attached = context.filter((source) => !removed.includes(source));
  async function ask(question: string, signal: AbortSignal) {
    setStored(null);
    const askedKey = contextKey;
    try {
      const result = onAsk
        ? await onAsk(question, attached, signal)
        : demoAnswer(question, attached);
      if (signal.aborted) return;
      setStored({ key: askedKey, value: visibleAnswer(result) });
    } catch (error) {
      if (signal.aborted) return;
      throw error;
    }
  }
  return (
    <section className={cn(panel, "grid w-80 max-w-full gap-3", className)}>
      <div className="flex justify-between gap-2">
        <strong>Спросить по уроку</strong>
        {onAsk ? null : <small className="text-muted-foreground">Демоответ</small>}
      </div>
      <div className="flex flex-wrap gap-1">
        {context.map((source) => {
          const hidden = removed.includes(source);
          return (
            <button
              key={source}
              type="button"
              aria-pressed={!hidden}
              onClick={() =>
                setRemoved((prev) =>
                  hidden
                    ? prev.filter((item) => item !== source)
                    : [...prev, source],
                )
              }
              className={
                "inline-flex max-w-full min-h-7 items-center gap-1 rounded-md border px-1.5 font-mono text-[10px]" +
                (hidden ? " border-dashed text-muted-foreground" : "")
              }
            >
              {hidden ? <Undo2 size={11} /> : <Paperclip size={11} />}
              <span className="min-w-0 truncate">{source}</span>
              {hidden ? null : <X size={11} />}
            </button>
          );
        })}
      </div>
      <PromptBox
        draftKey={contextKey}
        className="w-full p-2 shadow-none"
        suggestions={suggestions}
        onSend={ask}
      />
      <div aria-live="polite" className="empty:hidden">
        {answer ? (
          <div
            key={answer.text}
            className="grid gap-2 border-t pt-2 text-sm motion-safe:animate-in motion-safe:fade-in"
          >
            <p>{answer.text}</p>
            {hasCitation(answer.citation) ? (
              <LessonCitation
                {...answer.citation}
                className="w-full"
                onReturn={onReturn}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
