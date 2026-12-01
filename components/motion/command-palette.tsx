"use client";
import { cn } from "@/lib/utils";
import {
  panel as surfacePanel,
  secondary as surfaceSecondary,
  field as surfaceField,
} from "@/lib/takt-surface";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { Search, ArrowDownLeft, Command } from "lucide-react";

type PaletteCommand = { id: string; label: string };
type CommandInput = string | PaletteCommand;

function normalizeCommands(commands: CommandInput[]): PaletteCommand[] {
  return commands.map((command, index) => {
    if (typeof command === "string") return { id: "i" + index, label: command };
    const id = command.id.trim();
    return { id: id || "i" + index, label: command.label };
  });
}

function optionDomId(base: string, id: string) {
  return base + "-" + encodeURIComponent(id).replace(/%/g, "");
}

export function CommandPalette({
  className,
  commands = ["Новый проект", "Найти файл", "Настройки"],
  value: valueProp,
  defaultValue = null,
  onValueChange,
  onExecute,
}: {
  className?: string;
  commands?: CommandInput[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string) => void;
  onExecute?: (command: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const options = useRef(new Map<string, HTMLDivElement>());
  const base = useId().replace(/:/g, "");
  const listId = base + "-list";
  const inputId = base + "-input";
  const titleId = base + "-title";
  const labelId = base + "-label";
  const items = normalizeCommands(commands);
  const commandsKey = items.map((item) => item.id + "\0" + item.label).join("\n");
  const [seen, setSeen] = useState(commandsKey);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [internal, setInternal] = useState<string | null>(defaultValue);
  if (seen !== commandsKey) {
    setSeen(commandsKey);
    setInternal(defaultValue);
    setQuery("");
    setActive(0);
  }
  const value = valueProp ?? internal;
  const recent = items.find((item) => item.id === value);
  const ordered = recent
    ? [recent, ...items.filter((item) => item.id !== recent.id)]
    : items;
  const filtered = ordered.filter((item) =>
    item.label.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
  );
  const activeIndex =
    filtered.length === 0 ? 0 : Math.min(active, filtered.length - 1);
  const activeCommand = filtered[activeIndex];
  const activeId = activeCommand?.id ?? "";
  const activeDomId = activeId ? optionDomId(base, activeId) : undefined;

  useLayoutEffect(() => {
    if (!open || !activeId) return;
    options.current.get(activeId)?.scrollIntoView({ block: "nearest" });
  }, [open, activeId]);

  function close() {
    dialog.current?.close();
    setOpen(false);
  }
  function select(command: PaletteCommand) {
    if (valueProp === undefined) setInternal(command.id);
    onValueChange?.(command.id);
    onExecute?.(command.label);
    close();
  }
  function show() {
    setQuery("");
    setActive(0);
    setOpen(true);
    dialog.current?.showModal();
  }
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(surfacePanel + " flex items-center gap-3", className)}
        onClick={show}
      >
        <Search size={17} />
        {recent?.label || "Палитра команд"}{" "}
        <Command size={13} aria-hidden className="text-muted-foreground" />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="fixed inset-0 m-auto max-h-[80dvh] w-80 max-w-[calc(100vw-2rem)] rounded-2xl border bg-popover p-3 text-popover-foreground shadow-xl backdrop:bg-black/40"
        onClose={() => setOpen(false)}
      >
        <h2 id={titleId} className="mb-2 text-sm font-semibold">
          Палитра команд
        </h2>
        <label id={labelId} htmlFor={inputId} className="mb-1 block text-xs font-medium">
          Найти команду
        </label>
        <input
          id={inputId}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={activeDomId}
          aria-labelledby={labelId}
          className={surfaceField}
          placeholder="Найти команду"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (!filtered.length) return;
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const direction = event.key === "ArrowDown" ? 1 : -1;
              setActive((index) => {
                const current =
                  filtered.length === 0
                    ? 0
                    : Math.min(index, filtered.length - 1);
                return (current + direction + filtered.length) % filtered.length;
              });
            }
            if (event.key === "Enter" && activeCommand) {
              event.preventDefault();
              select(activeCommand);
            }
          }}
        />
        <div
          id={listId}
          role="listbox"
          aria-labelledby={titleId}
          className="my-2 grid max-h-[45dvh] gap-0.5 overflow-y-auto"
        >
          {filtered.length > 0
            ? filtered.map((command, index) => {
                const selected = index === activeIndex;
                return (
                  <div
                    key={command.id}
                    id={optionDomId(base, command.id)}
                    ref={(node) => {
                      if (node) options.current.set(command.id, node);
                      else options.current.delete(command.id);
                    }}
                    role="option"
                    aria-selected={selected}
                    className={
                      "flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-muted " +
                      (selected ? "bg-muted font-medium" : "")
                    }
                    onMouseEnter={() => setActive(index)}
                    onClick={() => select(command)}
                  >
                    <span>
                      {command.label}
                      {command.id === value ? (
                        <small className="ml-2 text-[9px] font-normal text-muted-foreground">
                          Недавно
                        </small>
                      ) : null}
                    </span>
                    {selected ? <ArrowDownLeft size={13} aria-hidden /> : null}
                  </div>
                );
              })
            : null}
        </div>
        {filtered.length === 0 ? (
          <p className="my-2 text-sm" aria-live="polite">
            Ничего не найдено
          </p>
        ) : null}
        <button type="button" className={surfaceSecondary} onClick={close}>
          Закрыть
        </button>
      </dialog>
    </>
  );
}
