"use client";
import { cn } from "@/lib/utils";
import {
  panel as surfacePanel,
  field as surfaceField,
} from "@/lib/takt-surface";

import { useId, useState } from "react";
import { X } from "lucide-react";

function duplicateNotice(tag: string) {
  return "Метка {tag} уже есть".replace("{tag}", tag);
}

export function TagInput({
  className,
  initial,
  defaultValue,
  value: valueProp,
  onChange,
}: {
  className?: string;
  initial?: string[];
  defaultValue?: string[];
  value?: string[];
  onChange?: (tags: string[]) => void;
}) {
  const [internal, setInternal] = useState(defaultValue ?? initial ?? ["Motion"]);
  const value = valueProp ?? internal;
  const sourceKey = valueProp ? valueProp.join("\0") : "";
  const [seenSource, setSeenSource] = useState(sourceKey);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  if (valueProp && seenSource !== sourceKey) {
    setSeenSource(sourceKey);
    setNotice("");
  }
  const fieldId = useId();
  const noticeId = useId().replace(/:/g, "");
  function commit(next: string[]) {
    setNotice("");
    if (valueProp === undefined) setInternal(next);
    onChange?.(next);
  }
  function add(raw: string) {
    const next = raw.trim();
    if (!next) return false;
    const duplicate = value.some(
      (tag) => tag.toLocaleLowerCase() === next.toLocaleLowerCase(),
    );
    if (duplicate) {
      setNotice(duplicateNotice(next));
      return false;
    }
    commit([...value, next]);
    return true;
  }
  return (
    <form
      className={cn(surfacePanel + " grid w-56 gap-2", className)}
      onSubmit={(event) => {
        event.preventDefault();
        if (add(draft)) setDraft("");
      }}
    >
      <div className="flex max-h-16 flex-wrap gap-1 overflow-auto">
        {value.map((tag) => (
          <button
            type="button"
            key={tag}
            className="inline-flex min-h-8 items-center gap-1 rounded-md border border-foreground/10 bg-muted px-2.5 py-1 text-xs hover:bg-accent motion-safe:animate-in motion-safe:zoom-in"
            onClick={() => commit(value.filter((item) => item !== tag))}
          >
            {"Удалить " + tag}
            <X aria-hidden="true" size={12} />
          </button>
        ))}
      </div>
      <label htmlFor={fieldId} className="text-xs font-medium">
        Новая метка
      </label>
      <input
        id={fieldId}
        aria-describedby={notice ? noticeId : undefined}
        className={surfaceField}
        placeholder="Метка + Enter"
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === "Backspace" && !draft && value.length) {
            event.preventDefault();
            commit(value.slice(0, -1));
          }
          if (event.key === "," && draft.trim()) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setNotice((current) => (current === "" ? current : ""));
        }}
      />
      {notice ? (
        <p id={noticeId} role="status" className="text-xs text-destructive">
          {notice}
        </p>
      ) : null}
    </form>
  );
}
