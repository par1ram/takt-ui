"use client";
import { cn } from "@/lib/utils";
import {
  panel as surfacePanel,
  field as surfaceField,
} from "@/lib/takt-surface";

import { useId, useState } from "react";

function duplicateNotice(tag: string) {
  return "Метка {tag} уже есть".replace("{tag}", tag);
}

export function TagInput({
  className,
  initial,
  defaultValue,
  value,
  onChange,
}: {
  className?: string;
  initial?: string[];
  defaultValue?: string[];
  value?: string[];
  onChange?: (tags: string[]) => void;
}) {
  const [internal, setInternal] = useState(defaultValue ?? initial ?? ["Motion"]);
  const tags = value ?? internal;
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const noticeId = useId().replace(/:/g, "");
  function commit(next: string[]) {
    setNotice("");
    if (value === undefined) setInternal(next);
    onChange?.(next);
  }
  function add(raw: string) {
    const next = raw.trim();
    if (!next) return;
    const duplicate = tags.some(
      (tag) => tag.toLocaleLowerCase() === next.toLocaleLowerCase(),
    );
    if (duplicate) {
      setNotice(duplicateNotice(next));
      return;
    }
    commit([...tags, next]);
  }
  return (
    <form
      className={cn(surfacePanel + " grid w-56 gap-2", className)}
      onSubmit={(e) => {
        e.preventDefault();
        add(draft);
        setDraft("");
      }}
    >
      <div className="flex max-h-16 flex-wrap gap-1 overflow-auto">
        {tags.map((t) => (
          <button
            type="button"
            key={t}
            aria-label={"Удалить " + t}
            className="min-h-8 rounded-md border border-foreground/10 bg-muted px-2.5 py-1 hover:bg-accent text-xs motion-safe:animate-in motion-safe:zoom-in"
            onClick={() => commit(tags.filter((x) => x !== t))}
          >
            {t} ×
          </button>
        ))}
      </div>
      <input
        aria-label="Новая метка"
        aria-describedby={notice ? noticeId : undefined}
        className={surfaceField}
        placeholder="Метка + Enter"
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === "Backspace" && !draft && tags.length) {
            e.preventDefault();
            commit(tags.slice(0, -1));
          }
          if (e.key === "," && draft.trim()) {
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }
        }}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
      {notice ? (
        <p id={noticeId} role="status" className="text-xs text-destructive">
          {notice}
        </p>
      ) : null}
    </form>
  );
}
