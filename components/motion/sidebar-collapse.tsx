"use client";
import { useState } from "react";
import {
  Bookmark,
  FileText,
  Folder,
  Image as Picture,
  PanelLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

type SidebarSection = {
  id?: string;
  label: string;
  items?: readonly string[];
};

const demoSections: readonly SidebarSection[] = [
  {
    id: "projects",
    label: "Проекты",
    items: ["Сетка макета", "Компоненты"],
  },
  {
    id: "collections",
    label: "Подборки",
    items: ["Референсы", "Типографика"],
  },
];
const sectionIcons = [Folder, Bookmark];

function sectionKey(section: SidebarSection, seen: Map<string, number>) {
  const base = section.id ?? section.label;
  const count = seen.get(base) ?? 0;
  seen.set(base, count + 1);
  return count === 0 ? base : base + "\0" + count;
}

export function SidebarCollapse({
  className,
  items,
  sections,
  open: openProp,
  onOpenChange,
  index: indexProp,
  onIndexChange,
  onSelect,
}: {
  className?: string;
  items?: readonly string[];
  sections?: readonly SidebarSection[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  index?: number;
  onIndexChange?: (index: number) => void;
  onSelect?: (index: number) => void;
}) {
  const resolved: readonly SidebarSection[] =
    sections ??
    (items
      ? items.map((label) => ({ label, items: [] as readonly string[] }))
      : demoSections);
  const [openState, setOpenState] = useState(true);
  const [requested, setActive] = useState(0);
  const open = openProp ?? openState;
  const requestedIndex = indexProp ?? requested;
  const active = Math.min(
    Math.max(0, requestedIndex),
    Math.max(0, resolved.length - 1),
  );
  const current = resolved[active];
  const files = current?.items ?? [];
  const keys = new Map<string, number>();
  return (
    <div
      className={cn(
        "flex w-[310px] max-w-full overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm",
        className,
      )}
    >
      <nav
        aria-label="Разделы студии"
        className={
          "shrink-0 overflow-hidden border-r bg-muted/55 p-1.5 motion-safe:transition-[width] motion-safe:duration-350 motion-safe:ease-[cubic-bezier(.22,1,.36,1)] " +
          (open ? "w-[124px]" : "w-11")
        }
      >
        <button
          type="button"
          aria-label={"Студия" + " · " + "Боковая панель"}
          aria-expanded={open}
          onClick={() => {
            const next = !open;
            if (openProp === undefined) setOpenState(next);
            onOpenChange?.(next);
          }}
          className="mb-3 flex h-8 w-full items-center gap-2 overflow-hidden rounded-md px-2 hover:bg-muted"
        >
          <PanelLeft size={15} className="shrink-0" />
          <span
            aria-hidden
            className={
              "text-xs font-semibold motion-safe:transition-opacity " +
              (open ? "opacity-100" : "opacity-0")
            }
          >
            Студия
          </span>
        </button>
        {resolved.map((section, sectionIndex) => {
          const Icon = sectionIcons[sectionIndex] ?? Folder;
          return (
            <button
              type="button"
              key={sectionKey(section, keys)}
              title={section.label}
              aria-label={section.label}
              aria-pressed={active === sectionIndex}
              onClick={() => {
                if (indexProp === undefined) setActive(sectionIndex);
                onIndexChange?.(sectionIndex);
                onSelect?.(sectionIndex);
              }}
              className="mb-1 flex h-8 w-full items-center gap-2 overflow-hidden rounded-md px-2 text-left text-xs text-muted-foreground hover:bg-muted aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:text-card-foreground aria-pressed:shadow-sm"
            >
              <Icon size={15} className="shrink-0" />
              <span className={open ? "opacity-100" : "opacity-0"}>
                {section.label}
              </span>
            </button>
          );
        })}
      </nav>
      <section className="min-w-0 flex-1 p-3.5">
        <h4 className="mb-3 text-sm font-semibold">{current?.label}</h4>
        {files.length > 0 ? (
          <ul
            key={current?.id ?? current?.label}
            className="grid gap-2 text-xs motion-safe:animate-in motion-safe:fade-in"
          >
            {files.map((file, index) => (
              <li className="flex items-center gap-2" key={file + "\0" + index}>
                <span className="grid size-7 shrink-0 place-items-center rounded-md border bg-muted/50">
                  {index > 0 ? <Picture size={13} /> : <FileText size={13} />}
                </span>
                <span className="truncate">{file}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">Нет файлов</p>
        )}
      </section>
    </div>
  );
}
