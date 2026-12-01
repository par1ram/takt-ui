// Ported from SmoothUI (https://smoothui.dev/docs/components/ai-task-list).
// Copyright (c) 2024 Eduardo Calvo. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { cn } from "@/lib/utils";
import { panel as surfacePanel } from "@/lib/takt-surface";

import { useState } from "react";
import { CircleCheck, Circle } from "lucide-react";

export type TaskItem = { id: string; label: string };

function asTask(entry: string | TaskItem, index: number): TaskItem {
  if (typeof entry === "string") return { id: String(index), label: entry };
  return { id: entry.id, label: entry.label };
}

export function TaskList({
  className,
  tasks = ["Собрать данные", "Проверить ответ", "Подготовить отчёт"],
  defaultValue = [],
  value,
  onChange,
}: {
  className?: string;
  tasks?: readonly (string | TaskItem)[];
  defaultValue?: string[];
  value?: string[];
  onChange?: (done: string[]) => void;
}) {
  const items = tasks.map(asTask);
  const tasksKey = items.map((task) => task.id + "\0" + task.label).join("\n");
  const [seen, setSeen] = useState(tasksKey);
  const [internal, setDone] = useState(defaultValue);
  if (seen !== tasksKey) {
    setSeen(tasksKey);
    setDone(defaultValue);
  }
  const known = new Set(items.map((task) => task.id));
  const done = (value ?? internal).filter((id) => known.has(id));
  function toggle(id: string) {
    const next = done.includes(id) ? done.filter((item) => item !== id) : [...done, id];
    if (value === undefined) setDone(next);
    onChange?.(next);
  }
  return (
    <div className={cn(surfacePanel + " grid w-52 gap-1", className)}>
      <header className="flex justify-between font-medium">
        Задачи{" "}
        <output>
          {done.length}/{items.length}
        </output>
      </header>
      <span aria-hidden className="h-1 overflow-hidden rounded-full bg-muted">
        <i
          className="block h-full origin-left bg-primary motion-safe:transition-transform"
          style={{
            transform: "scaleX(" + done.length / Math.max(1, items.length) + ")",
          }}
        />
      </span>
      {items.length === 0 ? (
        <p role="status">Задач нет</p>
      ) : null}
      {items.map((task) => (
        <button
          type="button"
          key={task.id}
          aria-pressed={done.includes(task.id)}
          className="flex min-h-8 items-center gap-2.5 rounded-md px-1.5 py-1 text-left text-xs hover:bg-muted"
          onClick={() => toggle(task.id)}
        >
          {done.includes(task.id) ? (
            <CircleCheck
              size={15}
              className="text-emerald-600 motion-safe:animate-in motion-safe:zoom-in-50"
            />
          ) : (
            <Circle size={15} />
          )}
          <span className={done.includes(task.id) ? "line-through opacity-60" : ""}>
            {task.label}
          </span>
        </button>
      ))}
    </div>
  );
}
